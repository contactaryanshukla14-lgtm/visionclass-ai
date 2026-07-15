"""
VisionClass AI - Database Setup
Async SQLite database engine and session management.
"""

import logging
from pathlib import Path
from sqlalchemy.ext.asyncio import (
    AsyncSession,
    async_sessionmaker,
    create_async_engine,
)
from app.config import settings
from app.database.models import Base

logger = logging.getLogger(__name__)

# Create async engine
engine = create_async_engine(
    settings.DATABASE_URL,
    echo=settings.DEBUG,
    connect_args={"check_same_thread": False},
)

# Session factory
async_session = async_sessionmaker(
    engine,
    class_=AsyncSession,
    expire_on_commit=False,
)


async def init_db():
    """Create all database tables."""
    async with engine.begin() as conn:
        await conn.run_sync(Base.metadata.create_all)
    logger.info("Database tables created")


async def get_db() -> AsyncSession:
    """Dependency for FastAPI routes — yields an async database session."""
    async with async_session() as session:
        try:
            yield session
        finally:
            await session.close()


async def shutdown_db():
    """Close the database engine."""
    await engine.dispose()
    logger.info("Database engine disposed")
