"""
VisionClass AI - Backend Server
FastAPI application with WebSocket streaming and REST API.
"""

import logging
from contextlib import asynccontextmanager
from fastapi import FastAPI
from fastapi.middleware.cors import CORSMiddleware

from app.config import settings
from app.database.db import init_db, shutdown_db
from app.api.routes import router as api_router
from app.websocket.handler import video_handler

# Configure logging
logging.basicConfig(
    level=logging.INFO,
    format="%(asctime)s | %(name)-30s | %(levelname)-7s | %(message)s",
    datefmt="%H:%M:%S",
)
logger = logging.getLogger(__name__)


@asynccontextmanager
async def lifespan(app: FastAPI):
    """Application lifecycle — startup and shutdown."""
    # Startup
    logger.info(f"Starting {settings.APP_NAME} v{settings.APP_VERSION}")
    await init_db()
    logger.info("Database initialized")

    # Pre-load YOLO model in background
    logger.info(f"Pre-loading YOLO model: {settings.YOLO_MODEL}")
    video_handler.detector.load()
    logger.info("YOLO model ready")

    yield

    # Shutdown
    logger.info("Shutting down...")
    await shutdown_db()
    video_handler.camera.stop()
    logger.info("Goodbye!")


# Create FastAPI app
app = FastAPI(
    title=settings.APP_NAME,
    version=settings.APP_VERSION,
    description="AI-Powered Classroom Intelligence Platform",
    lifespan=lifespan,
)

# CORS
app.add_middleware(
    CORSMiddleware,
    allow_origins=settings.CORS_ORIGINS,
    allow_credentials=True,
    allow_methods=["*"],
    allow_headers=["*"],
)

# REST routes
app.include_router(api_router)


# WebSocket endpoint
@app.websocket("/ws/video")
async def websocket_video(websocket):
    """WebSocket endpoint for live video streaming and metrics."""
    await video_handler.handle_websocket(websocket)


# Root
@app.get("/")
async def root():
    return {
        "name": settings.APP_NAME,
        "version": settings.APP_VERSION,
        "status": "running",
        "docs": "/docs",
    }
