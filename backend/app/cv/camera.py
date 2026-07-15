"""
VisionClass AI - Camera Manager
Handles webcam capture with OpenCV. Provides async-friendly frame grabbing.
"""

import cv2
import numpy as np
import time
import logging
from typing import Optional
from app.config import settings

logger = logging.getLogger(__name__)


class CameraManager:
    """Manages webcam capture lifecycle and frame grabbing."""

    def __init__(self, camera_index: int = settings.CAMERA_INDEX):
        self.camera_index = camera_index
        self.cap: Optional[cv2.VideoCapture] = None
        self._is_running = False
        self._last_frame_time = 0.0
        self._fps = 0.0

    @property
    def is_running(self) -> bool:
        return self._is_running and self.cap is not None and self.cap.isOpened()

    @property
    def fps(self) -> float:
        return self._fps

    def start(self, camera_index: Optional[int] = None) -> bool:
        """Start camera capture. Returns True if successful."""
        if camera_index is not None:
            self.camera_index = camera_index

        try:
            self.cap = cv2.VideoCapture(self.camera_index, cv2.CAP_DSHOW)

            if not self.cap.isOpened():
                # Fallback without DSHOW
                self.cap = cv2.VideoCapture(self.camera_index)

            if not self.cap.isOpened():
                logger.error(f"Failed to open camera {self.camera_index}")
                return False

            # Configure camera
            self.cap.set(cv2.CAP_PROP_FRAME_WIDTH, settings.FRAME_WIDTH)
            self.cap.set(cv2.CAP_PROP_FRAME_HEIGHT, settings.FRAME_HEIGHT)
            self.cap.set(cv2.CAP_PROP_FPS, settings.TARGET_FPS)
            self.cap.set(cv2.CAP_PROP_BUFFERSIZE, 1)

            self._is_running = True
            self._last_frame_time = time.time()
            logger.info(
                f"Camera {self.camera_index} started at "
                f"{int(self.cap.get(cv2.CAP_PROP_FRAME_WIDTH))}x"
                f"{int(self.cap.get(cv2.CAP_PROP_FRAME_HEIGHT))}"
            )
            return True

        except Exception as e:
            logger.error(f"Camera start error: {e}")
            self._is_running = False
            return False

    def stop(self):
        """Stop camera capture and release resources."""
        self._is_running = False
        if self.cap is not None:
            self.cap.release()
            self.cap = None
        logger.info("Camera stopped")

    def read_frame(self) -> Optional[np.ndarray]:
        """Read a single frame from the camera.
        
        Returns:
            numpy array (BGR) or None if camera is not available.
        """
        if not self.is_running:
            return None

        ret, frame = self.cap.read()
        if not ret:
            logger.warning("Failed to read frame from camera")
            return None

        # Calculate FPS
        now = time.time()
        dt = now - self._last_frame_time
        if dt > 0:
            self._fps = 1.0 / dt
        self._last_frame_time = now

        return frame

    def get_available_cameras(self, max_check: int = 5) -> list[dict]:
        """Enumerate available camera devices.
        
        Returns:
            List of dicts with camera index and info.
        """
        cameras = []
        for i in range(max_check):
            cap = cv2.VideoCapture(i, cv2.CAP_DSHOW)
            if cap.isOpened():
                w = int(cap.get(cv2.CAP_PROP_FRAME_WIDTH))
                h = int(cap.get(cv2.CAP_PROP_FRAME_HEIGHT))
                cameras.append({
                    "index": i,
                    "name": f"Camera {i}",
                    "resolution": f"{w}x{h}",
                })
                cap.release()
        return cameras

    def __del__(self):
        self.stop()
