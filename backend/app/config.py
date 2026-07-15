"""
VisionClass AI - Configuration
Central settings for the backend server, CV engine, and database.
"""

import os
from pathlib import Path
from pydantic_settings import BaseSettings
from dotenv import load_dotenv

load_dotenv()

BASE_DIR = Path(__file__).resolve().parent.parent


class Settings(BaseSettings):
    """Application settings loaded from environment variables."""

    # --- Server ---
    APP_NAME: str = "VisionClass AI"
    APP_VERSION: str = "1.0.0"
    HOST: str = "0.0.0.0"
    PORT: int = 8000
    DEBUG: bool = True
    CORS_ORIGINS: list[str] = ["http://localhost:3000", "http://127.0.0.1:3000"]

    # --- Database ---
    DATABASE_URL: str = f"sqlite+aiosqlite:///{BASE_DIR / 'data' / 'visionclass.db'}"

    # --- Computer Vision ---
    YOLO_MODEL: str = "yolo11m.pt"
    YOLO_CONFIDENCE: float = 0.35
    YOLO_IOU_THRESHOLD: float = 0.45
    CAMERA_INDEX: int = 0
    TARGET_FPS: int = 30
    FRAME_WIDTH: int = 1280
    FRAME_HEIGHT: int = 720

    # --- Classroom ---
    CLASSROOM_CAPACITY: int = 40

    # --- Tracking ---
    TRACK_THRESH: float = 0.25
    TRACK_BUFFER: int = 30
    MATCH_THRESH: float = 0.8
    EXIT_TIMEOUT_SECONDS: float = 30.0

    # --- Engagement ---
    MOVEMENT_WINDOW_SECONDS: float = 5.0
    STANDING_HEIGHT_RATIO: float = 2.5

    # --- AI / Gemini ---
    GEMINI_API_KEY: str = ""

    # --- Snapshots ---
    METRIC_SNAPSHOT_INTERVAL: float = 5.0
    AI_SUMMARY_INTERVAL: float = 150.0  # 2.5 minutes

    # --- YOLO Class IDs (COCO) ---
    PERSON_CLASS_ID: int = 0
    CHAIR_CLASS_ID: int = 56

    class Config:
        env_file = ".env"
        env_file_encoding = "utf-8"


settings = Settings()

# Ensure data directory exists
(BASE_DIR / "data").mkdir(parents=True, exist_ok=True)
