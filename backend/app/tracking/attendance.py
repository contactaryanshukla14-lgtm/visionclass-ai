"""
VisionClass AI - Attendance Engine
Privacy-friendly attendance tracking using temporary tracking IDs.
No facial recognition or biometric data stored.
"""

import time
import logging
from dataclasses import dataclass, field
from typing import Optional
from app.config import settings
from app.cv.tracker import TrackingResult

logger = logging.getLogger(__name__)


@dataclass
class AttendanceRecord:
    """A single attendance record for a tracked person."""
    track_id: int
    entered_at: float  # Unix timestamp
    last_seen: float
    exited_at: Optional[float] = None
    is_teacher: bool = False

    @property
    def is_active(self) -> bool:
        """Whether this person is still considered present."""
        return self.exited_at is None

    @property
    def duration_seconds(self) -> float:
        """Duration this person has been tracked."""
        end = self.exited_at if self.exited_at else time.time()
        return end - self.entered_at

    def to_dict(self) -> dict:
        return {
            "track_id": self.track_id,
            "entered_at": self.entered_at,
            "last_seen": self.last_seen,
            "exited_at": self.exited_at,
            "is_teacher": self.is_teacher,
            "is_active": self.is_active,
            "duration_seconds": round(self.duration_seconds, 1),
        }


class AttendanceEngine:
    """Tracks attendance using temporary tracking IDs.
    
    Each person entering the camera frame receives a temporary ID.
    The system tracks when they entered and when they left.
    No biometric data is stored - fully privacy-friendly.
    """

    def __init__(self, exit_timeout: float = settings.EXIT_TIMEOUT_SECONDS):
        self.exit_timeout = exit_timeout
        self._records: dict[int, AttendanceRecord] = {}
        self._session_start: float = time.time()
        self._total_entries: int = 0
        self._total_exits: int = 0

    def reset(self):
        """Reset attendance for a new session."""
        self._records.clear()
        self._session_start = time.time()
        self._total_entries = 0
        self._total_exits = 0

    def update(self, tracking_result: TrackingResult):
        """Update attendance based on tracking results.
        
        Args:
            tracking_result: Result from the tracker with active persons.
        """
        now = time.time()
        active_ids = tracking_result.active_track_ids

        # Update or create records for active tracks
        for person in tracking_result.tracked_persons:
            tid = person.track_id

            if tid in self._records:
                # Existing person - update last seen
                record = self._records[tid]
                record.last_seen = now
                record.is_teacher = person.is_teacher

                # Re-enter if previously exited
                if record.exited_at is not None:
                    record.exited_at = None
                    self._total_entries += 1
                    logger.debug(f"Track {tid} re-entered")
            else:
                # New person - create record
                self._records[tid] = AttendanceRecord(
                    track_id=tid,
                    entered_at=now,
                    last_seen=now,
                    is_teacher=person.is_teacher,
                )
                self._total_entries += 1
                logger.debug(f"Track {tid} entered ({'teacher' if person.is_teacher else 'student'})")

        # Check for exits - persons not seen for EXIT_TIMEOUT
        for tid, record in self._records.items():
            if record.is_active and tid not in active_ids:
                time_since_seen = now - record.last_seen
                if time_since_seen >= self.exit_timeout:
                    record.exited_at = now
                    self._total_exits += 1
                    logger.debug(f"Track {tid} exited (unseen for {time_since_seen:.1f}s)")

    @property
    def active_records(self) -> list[AttendanceRecord]:
        """Currently present persons."""
        return [r for r in self._records.values() if r.is_active]

    @property
    def all_records(self) -> list[AttendanceRecord]:
        """All attendance records (active + exited)."""
        return list(self._records.values())

    @property
    def current_count(self) -> int:
        """Number of currently present persons."""
        return len(self.active_records)

    @property
    def current_student_count(self) -> int:
        """Number of currently present students (excluding teacher)."""
        return sum(1 for r in self.active_records if not r.is_teacher)

    @property
    def total_unique_persons(self) -> int:
        """Total unique persons seen in this session."""
        return len(self._records)

    @property
    def total_entries(self) -> int:
        return self._total_entries

    @property
    def total_exits(self) -> int:
        return self._total_exits

    @property
    def session_duration(self) -> float:
        """Session duration in seconds."""
        return time.time() - self._session_start

    @property
    def average_session_duration(self) -> float:
        """Average time each person has been tracked (seconds)."""
        records = self.all_records
        if not records:
            return 0.0
        return sum(r.duration_seconds for r in records) / len(records)

    def get_timeline_data(self) -> list[dict]:
        """Get attendance data formatted for timeline visualization."""
        return [r.to_dict() for r in self.all_records]
