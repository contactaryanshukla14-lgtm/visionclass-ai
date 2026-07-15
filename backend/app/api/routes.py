"""
VisionClass AI - REST API Routes
Endpoints for sessions, metrics, attendance, and reports.
"""

import logging
from datetime import datetime
from fastapi import APIRouter, Depends, HTTPException
from sqlalchemy import select, desc
from sqlalchemy.ext.asyncio import AsyncSession
from sqlalchemy.orm import selectinload

from app.database.db import get_db
from app.database.models import (
    Session as DBSession,
    MetricSnapshot,
    AttendanceRecord,
    EngagementSnapshot,
    Report,
)

logger = logging.getLogger(__name__)
router = APIRouter(prefix="/api", tags=["api"])


# ──────────────────────── Health ────────────────────────

@router.get("/health")
async def health_check():
    """Health check endpoint."""
    return {
        "status": "healthy",
        "service": "VisionClass AI Backend",
        "timestamp": datetime.utcnow().isoformat(),
    }


# ──────────────────────── Sessions ────────────────────────

@router.get("/sessions")
async def list_sessions(db: AsyncSession = Depends(get_db)):
    """List all monitoring sessions, most recent first."""
    result = await db.execute(
        select(DBSession).order_by(desc(DBSession.started_at))
    )
    sessions = result.scalars().all()
    return {"sessions": [s.to_dict() for s in sessions]}


@router.get("/sessions/{session_id}")
async def get_session(session_id: int, db: AsyncSession = Depends(get_db)):
    """Get session details by ID."""
    result = await db.execute(
        select(DBSession).where(DBSession.id == session_id)
    )
    session = result.scalar_one_or_none()
    if not session:
        raise HTTPException(status_code=404, detail="Session not found")
    return session.to_dict()


# ──────────────────────── Metrics ────────────────────────

@router.get("/sessions/{session_id}/metrics")
async def get_session_metrics(session_id: int, db: AsyncSession = Depends(get_db)):
    """Get time-series metric snapshots for a session."""
    result = await db.execute(
        select(MetricSnapshot)
        .where(MetricSnapshot.session_id == session_id)
        .order_by(MetricSnapshot.timestamp)
    )
    snapshots = result.scalars().all()
    return {"metrics": [s.to_dict() for s in snapshots]}


# ──────────────────────── Attendance ────────────────────────

@router.get("/sessions/{session_id}/attendance")
async def get_session_attendance(session_id: int, db: AsyncSession = Depends(get_db)):
    """Get attendance records for a session."""
    result = await db.execute(
        select(AttendanceRecord)
        .where(AttendanceRecord.session_id == session_id)
        .order_by(AttendanceRecord.entered_at)
    )
    records = result.scalars().all()
    return {"attendance": [r.to_dict() for r in records]}


# ──────────────────────── Engagement ────────────────────────

@router.get("/sessions/{session_id}/engagement")
async def get_session_engagement(session_id: int, db: AsyncSession = Depends(get_db)):
    """Get engagement snapshots for a session."""
    result = await db.execute(
        select(EngagementSnapshot)
        .where(EngagementSnapshot.session_id == session_id)
        .order_by(EngagementSnapshot.timestamp)
    )
    snapshots = result.scalars().all()
    return {"engagement": [s.to_dict() for s in snapshots]}


# ──────────────────────── Reports ────────────────────────

@router.get("/reports")
async def list_reports(db: AsyncSession = Depends(get_db)):
    """List all generated reports."""
    result = await db.execute(
        select(Report).order_by(desc(Report.created_at))
    )
    reports = result.scalars().all()
    return {"reports": [r.to_dict() for r in reports]}


@router.get("/reports/{report_id}")
async def get_report(report_id: int, db: AsyncSession = Depends(get_db)):
    """Get a specific report by ID."""
    result = await db.execute(
        select(Report).where(Report.id == report_id)
    )
    report = result.scalar_one_or_none()
    if not report:
        raise HTTPException(status_code=404, detail="Report not found")
    return report.to_dict()


@router.post("/reports")
async def create_report(
    session_id: int,
    title: str = "Classroom Report",
    report_type: str = "inspection",
    summary_text: str = "",
    insights_text: str = "",
    recommendations_text: str = "",
    full_html: str = "",
    metrics_json: dict | None = None,
    db: AsyncSession = Depends(get_db),
):
    """Create a new report (called by Mastra agents)."""
    # Verify session exists
    result = await db.execute(
        select(DBSession).where(DBSession.id == session_id)
    )
    session = result.scalar_one_or_none()
    if not session:
        raise HTTPException(status_code=404, detail="Session not found")

    report = Report(
        session_id=session_id,
        title=title,
        report_type=report_type,
        summary_text=summary_text,
        insights_text=insights_text,
        recommendations_text=recommendations_text,
        full_html=full_html,
        metrics_json=metrics_json,
    )
    db.add(report)
    await db.commit()
    await db.refresh(report)

    return report.to_dict()


@router.delete("/reports/{report_id}")
async def delete_report(report_id: int, db: AsyncSession = Depends(get_db)):
    """Delete a report."""
    result = await db.execute(
        select(Report).where(Report.id == report_id)
    )
    report = result.scalar_one_or_none()
    if not report:
        raise HTTPException(status_code=404, detail="Report not found")

    await db.delete(report)
    await db.commit()
    return {"deleted": True, "id": report_id}
