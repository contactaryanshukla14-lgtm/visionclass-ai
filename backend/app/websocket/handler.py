"""
VisionClass AI - WebSocket Handler
Streams processed video frames and real-time metrics to the frontend.
"""

import asyncio
import base64
import json
import time
import logging
from datetime import datetime
from typing import Optional

import cv2
import numpy as np
from fastapi import WebSocket, WebSocketDisconnect

from app.config import settings
from app.cv.camera import CameraManager
from app.cv.detector import Detector
from app.cv.tracker import Tracker
from app.tracking.attendance import AttendanceEngine
from app.metrics.calculator import MetricsCalculator
from app.engagement.estimator import EngagementEstimator
from app.database.db import async_session
from app.database.models import (
    Session as DBSession,
    MetricSnapshot,
    AttendanceRecord as DBAttendanceRecord,
    EngagementSnapshot,
)

logger = logging.getLogger(__name__)


class VideoStreamHandler:
    """Manages the full CV pipeline and WebSocket streaming."""

    def __init__(self):
        self.camera = CameraManager()
        self.detector = Detector()
        self.tracker = Tracker()
        self.attendance = AttendanceEngine()
        self.metrics_calc = MetricsCalculator()
        self.engagement = EngagementEstimator()

        self._is_streaming = False
        self._current_session_id: Optional[int] = None
        self._last_snapshot_time: float = 0
        self._last_summary_time: float = 0

    async def handle_websocket(self, websocket: WebSocket):
        """Main WebSocket handler — receives commands, streams data."""
        await websocket.accept()
        logger.info("WebSocket client connected")

        try:
            # Send initial status
            await websocket.send_json({
                "type": "status",
                "data": {
                    "connected": True,
                    "streaming": self._is_streaming,
                    "cameras": self.camera.get_available_cameras(),
                },
            })

            # Listen for commands while also streaming
            while True:
                try:
                    # Non-blocking receive with timeout
                    message = await asyncio.wait_for(
                        websocket.receive_text(),
                        timeout=0.01,
                    )
                    await self._handle_command(message, websocket)
                except asyncio.TimeoutError:
                    pass
                except WebSocketDisconnect:
                    raise

                # If streaming, process and send frames
                if self._is_streaming:
                    await self._process_and_send_frame(websocket)
                else:
                    await asyncio.sleep(0.1)

        except WebSocketDisconnect:
            logger.info("WebSocket client disconnected")
        except Exception as e:
            logger.error(f"WebSocket error: {e}")
        finally:
            await self._stop_streaming()

    async def _handle_command(self, message: str, websocket: WebSocket):
        """Handle commands from the frontend."""
        try:
            cmd = json.loads(message)
            action = cmd.get("action")

            if action == "start":
                camera_index = cmd.get("camera_index", 0)
                await self._start_streaming(camera_index, websocket)
            elif action == "stop":
                await self._stop_streaming()
                await websocket.send_json({
                    "type": "status",
                    "data": {"streaming": False},
                })
            elif action == "cameras":
                cameras = self.camera.get_available_cameras()
                await websocket.send_json({
                    "type": "cameras",
                    "data": cameras,
                })
            elif action == "get_metrics_history":
                history = self.metrics_calc.get_history()
                await websocket.send_json({
                    "type": "metrics_history",
                    "data": history,
                })
            elif action == "get_engagement_history":
                history = self.engagement.get_history()
                await websocket.send_json({
                    "type": "engagement_history",
                    "data": history,
                })
            elif action == "get_attendance":
                timeline = self.attendance.get_timeline_data()
                await websocket.send_json({
                    "type": "attendance_data",
                    "data": timeline,
                })
            elif action == "get_summary":
                summary = self.metrics_calc.get_summary()
                await websocket.send_json({
                    "type": "session_summary",
                    "data": summary,
                })

        except json.JSONDecodeError:
            logger.warning(f"Invalid command: {message}")

    async def _start_streaming(self, camera_index: int, websocket: WebSocket):
        """Start the video processing pipeline."""
        if self._is_streaming:
            await self._stop_streaming()

        # Load model if needed
        self.detector.load()

        # Start camera
        success = self.camera.start(camera_index)
        if not success:
            await websocket.send_json({
                "type": "error",
                "data": {"message": f"Failed to open camera {camera_index}"},
            })
            return

        # Reset tracking state
        self.tracker.reset()
        self.attendance.reset()
        self.metrics_calc.reset()
        self.engagement.reset()

        # Create DB session
        async with async_session() as db:
            session = DBSession(
                started_at=datetime.utcnow(),
                is_active=True,
                classroom_capacity=settings.CLASSROOM_CAPACITY,
            )
            db.add(session)
            await db.commit()
            await db.refresh(session)
            self._current_session_id = session.id

        self._is_streaming = True
        self._last_snapshot_time = time.time()
        self._last_summary_time = time.time()

        await websocket.send_json({
            "type": "status",
            "data": {
                "streaming": True,
                "session_id": self._current_session_id,
            },
        })

        logger.info(f"Streaming started (session {self._current_session_id})")

    async def _stop_streaming(self):
        """Stop the video processing pipeline."""
        if not self._is_streaming:
            return

        self._is_streaming = False
        self.camera.stop()

        # Close DB session
        if self._current_session_id is not None:
            async with async_session() as db:
                from sqlalchemy import select
                result = await db.execute(
                    select(DBSession).where(DBSession.id == self._current_session_id)
                )
                session = result.scalar_one_or_none()
                if session:
                    session.is_active = False
                    session.ended_at = datetime.utcnow()
                    summary = self.metrics_calc.get_summary()
                    session.max_attendance = summary.get("max_attendance", 0)
                    session.avg_attendance = summary.get("avg_attendance", 0)
                    session.avg_occupancy = summary.get("avg_occupancy", 0)
                    session.total_entries = self.attendance.total_entries
                    session.total_exits = self.attendance.total_exits
                    session.total_unique_persons = self.attendance.total_unique_persons

                    # Save final attendance records
                    for record in self.attendance.all_records:
                        db_record = DBAttendanceRecord(
                            session_id=self._current_session_id,
                            track_id=record.track_id,
                            entered_at=datetime.fromtimestamp(record.entered_at),
                            exited_at=datetime.fromtimestamp(record.exited_at) if record.exited_at else None,
                            is_teacher=record.is_teacher,
                            duration_seconds=record.duration_seconds,
                        )
                        db.add(db_record)

                    await db.commit()

        logger.info(f"Streaming stopped (session {self._current_session_id})")
        self._current_session_id = None

    async def _process_and_send_frame(self, websocket: WebSocket):
        """Process one frame through the full pipeline and send results."""
        # Read frame
        frame = self.camera.read_frame()
        if frame is None:
            await asyncio.sleep(0.01)
            return

        # Detect
        detection = self.detector.detect(frame)

        # Track persons
        tracking = self.tracker.update(detection.persons)

        # Update attendance
        self.attendance.update(tracking)

        # Calculate metrics
        metrics = self.metrics_calc.calculate(
            detection, tracking, self.attendance, self.camera.fps,
        )

        # Estimate engagement
        engagement = self.engagement.estimate(tracking)

        # Annotate frame with tracking info
        annotated = self.tracker.annotate_frame(
            detection.annotated_frame if detection.annotated_frame is not None else frame,
            tracking,
        )

        # Add metrics overlay to frame
        self._draw_overlay(annotated, metrics, engagement)

        # Encode frame to JPEG
        _, buffer = cv2.imencode(
            ".jpg",
            annotated,
            [cv2.IMWRITE_JPEG_QUALITY, 70],
        )
        frame_b64 = base64.b64encode(buffer).decode("utf-8")

        # Send to frontend
        try:
            await websocket.send_json({
                "type": "frame",
                "data": {
                    "frame": frame_b64,
                    "metrics": metrics.to_dict(),
                    "engagement": engagement.to_dict(),
                    "attendance_count": self.attendance.current_student_count,
                    "session_id": self._current_session_id,
                },
            })
        except Exception as e:
            logger.error(f"Failed to send frame: {e}")
            return

        # Periodic DB snapshots
        now = time.time()
        if now - self._last_snapshot_time >= settings.METRIC_SNAPSHOT_INTERVAL:
            await self._save_snapshot(metrics, engagement)
            self._last_snapshot_time = now

        # Small yield to prevent blocking
        await asyncio.sleep(0.001)

    def _draw_overlay(self, frame: np.ndarray, metrics, engagement) -> None:
        """Draw status overlay on the frame."""
        h, w = frame.shape[:2]

        # Semi-transparent background bar at bottom
        overlay = frame.copy()
        cv2.rectangle(overlay, (0, h - 80), (w, h), (0, 0, 0), -1)
        cv2.addWeighted(overlay, 0.6, frame, 0.4, 0, frame)

        # Metrics text
        y = h - 55
        texts = [
            f"Students: {metrics.current_student_count}",
            f"Occupancy: {metrics.occupancy_percentage:.0f}%",
            f"Teacher: {'Yes' if metrics.teacher_present else 'No'}",
            f"Engagement: {engagement.engagement_percentage:.0f}%",
            f"FPS: {metrics.fps:.1f}",
            f"Latency: {metrics.detection_latency_ms:.0f}ms",
        ]

        x = 10
        for text in texts:
            cv2.putText(frame, text, (x, y), cv2.FONT_HERSHEY_SIMPLEX, 0.5, (0, 255, 255), 1)
            x += 200

    async def _save_snapshot(self, metrics, engagement):
        """Save metrics and engagement snapshots to the database."""
        if self._current_session_id is None:
            return

        try:
            async with async_session() as db:
                metric_snap = MetricSnapshot(
                    session_id=self._current_session_id,
                    timestamp=datetime.utcnow(),
                    student_count=metrics.current_student_count,
                    total_count=metrics.current_total_count,
                    occupancy_percentage=metrics.occupancy_percentage,
                    teacher_present=metrics.teacher_present,
                    chairs_detected=metrics.total_chairs_detected,
                    fps=metrics.fps,
                    latency_ms=metrics.detection_latency_ms,
                )
                db.add(metric_snap)

                eng_snap = EngagementSnapshot(
                    session_id=self._current_session_id,
                    timestamp=datetime.utcnow(),
                    engagement_percentage=engagement.engagement_percentage,
                    activity_level=engagement.activity_level,
                    attention_estimate=engagement.attention_estimate,
                    movement_score=engagement.movement_score,
                    standing_count=engagement.standing_count,
                    sitting_count=engagement.sitting_count,
                )
                db.add(eng_snap)

                await db.commit()
        except Exception as e:
            logger.error(f"Failed to save snapshot: {e}")


# Singleton handler
video_handler = VideoStreamHandler()
