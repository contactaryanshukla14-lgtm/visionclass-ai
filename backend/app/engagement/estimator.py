"""
VisionClass AI - Engagement Estimator
Estimates classroom engagement from movement-based heuristics.

IMPORTANT: These are ESTIMATES derived from observable movement patterns,
not direct measurements of learning or attention.
"""

import time
import math
import logging
from dataclasses import dataclass
from collections import deque
from app.config import settings
from app.cv.tracker import TrackingResult, TrackedPerson

logger = logging.getLogger(__name__)


@dataclass
class EngagementMetrics:
    """Estimated engagement metrics for the classroom."""
    timestamp: float = 0.0

    # Core estimates (0-100)
    engagement_percentage: float = 0.0
    activity_level: str = "Unknown"  # Low, Moderate, High
    attention_estimate: str = "Unknown"  # Low, Moderate, High

    # Raw signals
    avg_movement: float = 0.0
    standing_count: int = 0
    sitting_count: int = 0
    movement_score: float = 0.0  # 0 = no movement, 100 = lots of movement

    def to_dict(self) -> dict:
        return {
            "timestamp": self.timestamp,
            "engagement_percentage": round(self.engagement_percentage, 1),
            "activity_level": self.activity_level,
            "attention_estimate": self.attention_estimate,
            "avg_movement": round(self.avg_movement, 2),
            "standing_count": self.standing_count,
            "sitting_count": self.sitting_count,
            "movement_score": round(self.movement_score, 1),
        }


class EngagementEstimator:
    """Estimates classroom engagement from YOLO tracking data.
    
    Heuristics:
    - Movement: Large movements = higher activity, but very high movement may indicate
      distraction. Moderate, stable movement suggests engagement.
    - Standing vs Sitting: Uses bbox height/width ratio to estimate posture.
    - Engagement: Composite score weighted from movement stability and posture.
    
    All values are clearly labeled as ESTIMATES.
    """

    def __init__(self, window_seconds: float = settings.MOVEMENT_WINDOW_SECONDS):
        self.window_seconds = window_seconds
        # Previous positions per track ID: {tid: deque of (time, cx, cy)}
        self._position_history: dict[int, deque] = {}
        self._engagement_history: deque[EngagementMetrics] = deque(maxlen=500)

    def reset(self):
        """Reset for a new session."""
        self._position_history.clear()
        self._engagement_history.clear()

    def estimate(self, tracking_result: TrackingResult) -> EngagementMetrics:
        """Estimate engagement from current tracking data.
        
        Args:
            tracking_result: Result from the tracker.
            
        Returns:
            EngagementMetrics with estimated values.
        """
        now = time.time()

        if not tracking_result.tracked_persons:
            metrics = EngagementMetrics(
                timestamp=now,
                engagement_percentage=0.0,
                activity_level="No Students",
                attention_estimate="N/A",
            )
            self._engagement_history.append(metrics)
            return metrics

        # Filter to students only (exclude teacher)
        students = [p for p in tracking_result.tracked_persons if not p.is_teacher]

        if not students:
            metrics = EngagementMetrics(
                timestamp=now,
                engagement_percentage=0.0,
                activity_level="No Students",
                attention_estimate="N/A",
            )
            self._engagement_history.append(metrics)
            return metrics

        # Update position history
        self._update_positions(students, now)

        # Calculate movement per student
        movements = []
        for student in students:
            movement = self._calculate_movement(student.track_id, now)
            movements.append(movement)

        avg_movement = sum(movements) / len(movements) if movements else 0
        max_movement = max(movements) if movements else 0

        # Standing vs sitting estimation
        standing = 0
        sitting = 0
        for student in students:
            ratio = student.bbox_height / max(student.bbox_width, 1)
            if ratio >= settings.STANDING_HEIGHT_RATIO:
                standing += 1
            else:
                sitting += 1

        # Movement score (0-100): higher = more movement
        # Normalize using typical movement range
        movement_score = min(100, avg_movement * 10)

        # Engagement estimation
        # Low movement + mostly sitting = high engagement (attentive class)
        # High movement + standing = lower engagement (distracted)
        stability_factor = max(0, 100 - movement_score)  # Inverse of movement
        sitting_ratio = sitting / len(students) if students else 0
        posture_factor = sitting_ratio * 100

        # Weighted composite
        engagement = (stability_factor * 0.6 + posture_factor * 0.4)
        engagement = max(0, min(100, engagement))

        # Activity level
        if movement_score < 20:
            activity_level = "Low"
        elif movement_score < 50:
            activity_level = "Moderate"
        else:
            activity_level = "High"

        # Attention estimate (based on engagement)
        if engagement >= 70:
            attention = "High"
        elif engagement >= 40:
            attention = "Moderate"
        else:
            attention = "Low"

        metrics = EngagementMetrics(
            timestamp=now,
            engagement_percentage=engagement,
            activity_level=activity_level,
            attention_estimate=attention,
            avg_movement=avg_movement,
            standing_count=standing,
            sitting_count=sitting,
            movement_score=movement_score,
        )

        self._engagement_history.append(metrics)
        return metrics

    def _update_positions(self, students: list[TrackedPerson], now: float):
        """Record current positions for movement tracking."""
        active_ids = set()
        for student in students:
            tid = student.track_id
            active_ids.add(tid)

            if tid not in self._position_history:
                self._position_history[tid] = deque(maxlen=100)

            self._position_history[tid].append((now, student.center[0], student.center[1]))

        # Clean up old IDs
        stale_ids = [tid for tid in self._position_history if tid not in active_ids]
        for tid in stale_ids:
            # Keep for a while in case they return
            if self._position_history[tid]:
                last_time = self._position_history[tid][-1][0]
                if now - last_time > self.window_seconds * 2:
                    del self._position_history[tid]

    def _calculate_movement(self, track_id: int, now: float) -> float:
        """Calculate average movement (pixels/second) for a track ID within the time window."""
        if track_id not in self._position_history:
            return 0.0

        history = self._position_history[track_id]
        if len(history) < 2:
            return 0.0

        # Filter to window
        window_start = now - self.window_seconds
        recent = [(t, x, y) for t, x, y in history if t >= window_start]

        if len(recent) < 2:
            return 0.0

        # Calculate total displacement
        total_dist = 0.0
        for i in range(1, len(recent)):
            t0, x0, y0 = recent[i - 1]
            t1, x1, y1 = recent[i]
            dist = math.sqrt((x1 - x0) ** 2 + (y1 - y0) ** 2)
            total_dist += dist

        time_span = recent[-1][0] - recent[0][0]
        if time_span <= 0:
            return 0.0

        return total_dist / time_span  # pixels per second

    def get_history(self, last_n: int | None = None) -> list[dict]:
        """Get engagement history for charting."""
        history = list(self._engagement_history)
        if last_n is not None:
            history = history[-last_n:]
        return [m.to_dict() for m in history]
