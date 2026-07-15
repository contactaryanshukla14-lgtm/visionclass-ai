"""
VisionClass AI - Multi-Object Tracker
ByteTrack-based tracking via supervision library.
Assigns persistent IDs to detected persons across frames.
"""

import numpy as np
import logging
from dataclasses import dataclass
from typing import Optional
import supervision as sv
from app.config import settings

logger = logging.getLogger(__name__)


@dataclass
class TrackedPerson:
    """A single tracked person with metadata."""
    track_id: int
    bbox: tuple[float, float, float, float]  # x1, y1, x2, y2
    confidence: float
    center: tuple[float, float]
    bbox_width: float
    bbox_height: float
    is_teacher: bool = False


@dataclass
class TrackingResult:
    """Result from tracking on a single frame."""
    tracked_persons: list[TrackedPerson]
    tracked_detections: sv.Detections
    active_track_ids: set[int]
    teacher_track_id: Optional[int]
    student_count: int
    teacher_present: bool


class Tracker:
    """ByteTrack multi-object tracker for classroom person tracking."""

    def __init__(self):
        self.byte_tracker = sv.ByteTrack(
            track_activation_threshold=settings.TRACK_THRESH,
            lost_track_buffer=settings.TRACK_BUFFER,
            minimum_matching_threshold=settings.MATCH_THRESH,
            frame_rate=settings.TARGET_FPS,
        )
        self._all_seen_ids: set[int] = set()
        self._teacher_track_id: Optional[int] = None
        self._teacher_score: dict[int, float] = {}

    def reset(self):
        """Reset tracker state for a new session."""
        self.byte_tracker = sv.ByteTrack(
            track_activation_threshold=settings.TRACK_THRESH,
            lost_track_buffer=settings.TRACK_BUFFER,
            minimum_matching_threshold=settings.MATCH_THRESH,
            frame_rate=settings.TARGET_FPS,
        )
        self._all_seen_ids.clear()
        self._teacher_track_id = None
        self._teacher_score.clear()

    def update(self, person_detections: sv.Detections) -> TrackingResult:
        """Update tracker with new person detections.
        
        Args:
            person_detections: supervision Detections for persons only.
            
        Returns:
            TrackingResult with tracked persons, IDs, and teacher detection.
        """
        if len(person_detections) == 0:
            return TrackingResult(
                tracked_persons=[],
                tracked_detections=person_detections,
                active_track_ids=set(),
                teacher_track_id=self._teacher_track_id,
                student_count=0,
                teacher_present=False,
            )

        # Run ByteTrack
        tracked = self.byte_tracker.update_with_detections(person_detections)

        # Extract tracked persons
        tracked_persons = []
        active_ids = set()

        for i in range(len(tracked)):
            bbox = tracked.xyxy[i]
            track_id = tracked.tracker_id[i] if tracked.tracker_id is not None else i
            confidence = tracked.confidence[i] if tracked.confidence is not None else 0.0

            x1, y1, x2, y2 = bbox
            center = ((x1 + x2) / 2, (y1 + y2) / 2)
            w = x2 - x1
            h = y2 - y1

            # Track all seen IDs
            self._all_seen_ids.add(int(track_id))
            active_ids.add(int(track_id))

            # Teacher heuristic: accumulate score based on bbox area
            # The teacher is typically the largest person, standing at the front
            area = w * h
            self._teacher_score[int(track_id)] = (
                self._teacher_score.get(int(track_id), 0) * 0.9 + area * 0.1
            )

            tracked_persons.append(TrackedPerson(
                track_id=int(track_id),
                bbox=(float(x1), float(y1), float(x2), float(y2)),
                confidence=float(confidence),
                center=(float(center[0]), float(center[1])),
                bbox_width=float(w),
                bbox_height=float(h),
            ))

        # Identify teacher: the person with the highest accumulated area score
        # among currently active tracks
        teacher_id = None
        if self._teacher_score and active_ids:
            active_scores = {
                tid: score
                for tid, score in self._teacher_score.items()
                if tid in active_ids
            }
            if active_scores:
                teacher_id = max(active_scores, key=active_scores.get)
                self._teacher_track_id = teacher_id

        # Mark teacher in tracked persons
        for person in tracked_persons:
            if person.track_id == teacher_id:
                person.is_teacher = True

        student_count = sum(1 for p in tracked_persons if not p.is_teacher)
        teacher_present = any(p.is_teacher for p in tracked_persons)

        return TrackingResult(
            tracked_persons=tracked_persons,
            tracked_detections=tracked,
            active_track_ids=active_ids,
            teacher_track_id=teacher_id,
            student_count=student_count,
            teacher_present=teacher_present,
        )

    @property
    def all_seen_ids(self) -> set[int]:
        """All unique track IDs seen since last reset."""
        return self._all_seen_ids.copy()

    def annotate_frame(
        self,
        frame: np.ndarray,
        tracking_result: TrackingResult,
    ) -> np.ndarray:
        """Annotate frame with tracking IDs and teacher label."""
        if len(tracking_result.tracked_detections) == 0:
            return frame

        # Create labels with track IDs
        labels = []
        for person in tracking_result.tracked_persons:
            role = "Teacher" if person.is_teacher else "Student"
            labels.append(f"#{person.track_id} {role}")

        # Box annotator with colors based on role
        box_annotator = sv.BoxAnnotator(thickness=2)
        label_annotator = sv.LabelAnnotator(
            text_scale=0.5,
            text_thickness=1,
            text_padding=5,
        )

        frame = box_annotator.annotate(
            scene=frame,
            detections=tracking_result.tracked_detections,
        )
        frame = label_annotator.annotate(
            scene=frame,
            detections=tracking_result.tracked_detections,
            labels=labels,
        )

        return frame
