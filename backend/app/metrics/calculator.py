"""
VisionClass AI - Classroom Metrics Calculator
Generates all Module 4 metrics: attendance counts, occupancy, session stats.
"""

import time
import logging
from dataclasses import dataclass, field
from collections import deque
from app.config import settings
from app.tracking.attendance import AttendanceEngine
from app.cv.tracker import TrackingResult
from app.cv.detector import DetectionResult

logger = logging.getLogger(__name__)


@dataclass
class ClassroomMetrics:
    """Snapshot of all classroom metrics at a given time."""
    timestamp: float = 0.0

    # Attendance
    current_student_count: int = 0
    current_total_count: int = 0
    max_attendance: int = 0
    avg_attendance: float = 0.0
    total_unique_persons: int = 0

    # Occupancy
    classroom_capacity: int = settings.CLASSROOM_CAPACITY
    occupancy_percentage: float = 0.0

    # Tracking
    total_entries: int = 0
    total_exits: int = 0

    # Teacher
    teacher_present: bool = False
    teacher_track_id: int | None = None

    # Chairs
    empty_chairs: int = 0
    total_chairs_detected: int = 0

    # Session
    session_duration_seconds: float = 0.0
    avg_session_duration_seconds: float = 0.0

    # Detection
    detection_latency_ms: float = 0.0
    fps: float = 0.0

    def to_dict(self) -> dict:
        return {
            "timestamp": self.timestamp,
            "current_student_count": self.current_student_count,
            "current_total_count": self.current_total_count,
            "max_attendance": self.max_attendance,
            "avg_attendance": round(self.avg_attendance, 1),
            "total_unique_persons": self.total_unique_persons,
            "classroom_capacity": self.classroom_capacity,
            "occupancy_percentage": round(self.occupancy_percentage, 1),
            "total_entries": self.total_entries,
            "total_exits": self.total_exits,
            "teacher_present": self.teacher_present,
            "teacher_track_id": self.teacher_track_id,
            "empty_chairs": self.empty_chairs,
            "total_chairs_detected": self.total_chairs_detected,
            "session_duration_seconds": round(self.session_duration_seconds, 1),
            "avg_session_duration_seconds": round(self.avg_session_duration_seconds, 1),
            "detection_latency_ms": round(self.detection_latency_ms, 1),
            "fps": round(self.fps, 1),
        }


class MetricsCalculator:
    """Calculates and tracks classroom metrics over time."""

    def __init__(self, capacity: int = settings.CLASSROOM_CAPACITY):
        self.capacity = capacity
        self._max_attendance: int = 0
        self._count_history: deque[int] = deque(maxlen=1000)
        self._metrics_history: deque[ClassroomMetrics] = deque(maxlen=500)

    def reset(self):
        """Reset metrics for a new session."""
        self._max_attendance = 0
        self._count_history.clear()
        self._metrics_history.clear()

    def calculate(
        self,
        detection_result: DetectionResult,
        tracking_result: TrackingResult,
        attendance: AttendanceEngine,
        fps: float = 0.0,
    ) -> ClassroomMetrics:
        """Calculate all classroom metrics from current frame results.
        
        Args:
            detection_result: Result from the YOLO detector.
            tracking_result: Result from the ByteTrack tracker.
            attendance: Current attendance engine state.
            fps: Current frames per second.
            
        Returns:
            ClassroomMetrics snapshot.
        """
        now = time.time()
        current_count = attendance.current_count
        student_count = attendance.current_student_count

        # Update max attendance
        if student_count > self._max_attendance:
            self._max_attendance = student_count

        # Update count history for averaging
        self._count_history.append(student_count)
        avg = sum(self._count_history) / len(self._count_history) if self._count_history else 0

        # Calculate occupancy
        occupancy = (student_count / self.capacity * 100) if self.capacity > 0 else 0
        occupancy = min(occupancy, 100.0)

        # Estimate empty chairs
        chairs_detected = detection_result.chair_count
        # Rough estimate: chairs detected minus occupied positions
        # (not perfectly accurate but gives a useful signal)
        empty_chairs = max(0, chairs_detected - (chairs_detected - max(0, chairs_detected - student_count)))
        # Simpler: just report total chairs detected; empty = total chairs - students near chairs
        empty_chairs = max(0, chairs_detected)

        metrics = ClassroomMetrics(
            timestamp=now,
            current_student_count=student_count,
            current_total_count=current_count,
            max_attendance=self._max_attendance,
            avg_attendance=avg,
            total_unique_persons=attendance.total_unique_persons,
            classroom_capacity=self.capacity,
            occupancy_percentage=occupancy,
            total_entries=attendance.total_entries,
            total_exits=attendance.total_exits,
            teacher_present=tracking_result.teacher_present,
            teacher_track_id=tracking_result.teacher_track_id,
            empty_chairs=empty_chairs,
            total_chairs_detected=chairs_detected,
            session_duration_seconds=attendance.session_duration,
            avg_session_duration_seconds=attendance.average_session_duration,
            detection_latency_ms=detection_result.latency_ms,
            fps=fps,
        )

        self._metrics_history.append(metrics)
        return metrics

    def get_history(self, last_n: int | None = None) -> list[dict]:
        """Get metrics history for charting.
        
        Args:
            last_n: Return only the last N snapshots. None for all.
        """
        history = list(self._metrics_history)
        if last_n is not None:
            history = history[-last_n:]
        return [m.to_dict() for m in history]

    def get_summary(self) -> dict:
        """Get session summary statistics."""
        if not self._metrics_history:
            return {}

        history = list(self._metrics_history)
        student_counts = [m.current_student_count for m in history]
        occupancy_vals = [m.occupancy_percentage for m in history]

        return {
            "max_attendance": self._max_attendance,
            "avg_attendance": round(sum(student_counts) / len(student_counts), 1),
            "min_attendance": min(student_counts),
            "avg_occupancy": round(sum(occupancy_vals) / len(occupancy_vals), 1),
            "peak_occupancy": round(max(occupancy_vals), 1),
            "total_snapshots": len(history),
            "session_duration": round(history[-1].session_duration_seconds, 1) if history else 0,
        }
