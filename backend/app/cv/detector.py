"""
VisionClass AI - YOLOv11 Detection Engine
Detects persons and chairs in classroom frames using YOLOv11m.
"""

import cv2
import numpy as np
import logging
import time
from dataclasses import dataclass, field
from typing import Optional
from ultralytics import YOLO
import supervision as sv
from app.config import settings

logger = logging.getLogger(__name__)


@dataclass
class DetectionResult:
    """Result from a single frame detection."""
    detections: sv.Detections
    persons: sv.Detections
    chairs: sv.Detections
    person_count: int = 0
    chair_count: int = 0
    latency_ms: float = 0.0
    annotated_frame: Optional[np.ndarray] = None

    def __post_init__(self):
        self.person_count = len(self.persons)
        self.chair_count = len(self.chairs)


class Detector:
    """YOLOv11m-based object detector for classroom analysis."""

    def __init__(self, model_path: str = settings.YOLO_MODEL):
        self.model_path = model_path
        self.model: Optional[YOLO] = None
        self._box_annotator: Optional[sv.BoxAnnotator] = None
        self._label_annotator: Optional[sv.LabelAnnotator] = None
        self._loaded = False

    def load(self):
        """Load the YOLO model. Call once at startup."""
        if self._loaded:
            return

        logger.info(f"Loading YOLO model: {self.model_path}")
        start = time.time()
        self.model = YOLO(self.model_path)
        elapsed = time.time() - start
        logger.info(f"YOLO model loaded in {elapsed:.2f}s")

        # Annotation styling
        self._box_annotator = sv.BoxAnnotator(
            thickness=2,
        )
        self._label_annotator = sv.LabelAnnotator(
            text_scale=0.5,
            text_thickness=1,
            text_padding=5,
        )

        self._loaded = True

    def detect(self, frame: np.ndarray) -> DetectionResult:
        """Run detection on a single frame.
        
        Args:
            frame: BGR numpy array from camera.
            
        Returns:
            DetectionResult with all detections, filtered by class.
        """
        if not self._loaded:
            self.load()

        start = time.time()

        # Run inference
        results = self.model(
            frame,
            conf=settings.YOLO_CONFIDENCE,
            iou=settings.YOLO_IOU_THRESHOLD,
            classes=[settings.PERSON_CLASS_ID, settings.CHAIR_CLASS_ID],
            verbose=False,
        )[0]

        # Convert to supervision Detections
        detections = sv.Detections.from_ultralytics(results)

        # Filter by class
        person_mask = detections.class_id == settings.PERSON_CLASS_ID
        chair_mask = detections.class_id == settings.CHAIR_CLASS_ID

        persons = detections[person_mask]
        chairs = detections[chair_mask]

        latency = (time.time() - start) * 1000  # ms

        # Annotate frame
        annotated = self._annotate_frame(frame.copy(), persons, chairs)

        return DetectionResult(
            detections=detections,
            persons=persons,
            chairs=chairs,
            latency_ms=latency,
            annotated_frame=annotated,
        )

    def _annotate_frame(
        self,
        frame: np.ndarray,
        persons: sv.Detections,
        chairs: sv.Detections,
    ) -> np.ndarray:
        """Draw bounding boxes and labels on the frame."""
        # Draw person boxes (blue)
        if len(persons) > 0:
            person_labels = [
                f"Person {conf:.0%}"
                for conf in (persons.confidence if persons.confidence is not None else [])
            ]
            frame = self._box_annotator.annotate(
                scene=frame,
                detections=persons,
            )
            if person_labels:
                frame = self._label_annotator.annotate(
                    scene=frame,
                    detections=persons,
                    labels=person_labels,
                )

        # Draw chair boxes (green)
        if len(chairs) > 0:
            chair_labels = [
                f"Chair {conf:.0%}"
                for conf in (chairs.confidence if chairs.confidence is not None else [])
            ]
            frame = self._box_annotator.annotate(
                scene=frame,
                detections=chairs,
            )
            if chair_labels:
                frame = self._label_annotator.annotate(
                    scene=frame,
                    detections=chairs,
                    labels=chair_labels,
                )

        # Draw info overlay
        info_text = f"Persons: {len(persons)} | Chairs: {len(chairs)}"
        cv2.putText(
            frame,
            info_text,
            (10, 30),
            cv2.FONT_HERSHEY_SIMPLEX,
            0.8,
            (0, 255, 255),
            2,
        )

        return frame
