"""
VisionClass AI - Database Models
SQLAlchemy models for sessions, metrics, attendance, engagement, and reports.
"""

from datetime import datetime
from sqlalchemy import (
    Column, Integer, Float, String, Boolean, Text, DateTime, JSON,
    ForeignKey, create_engine,
)
from sqlalchemy.orm import DeclarativeBase, relationship


class Base(DeclarativeBase):
    pass


class Session(Base):
    """A classroom monitoring session."""
    __tablename__ = "sessions"

    id = Column(Integer, primary_key=True, autoincrement=True)
    started_at = Column(DateTime, default=datetime.utcnow, nullable=False)
    ended_at = Column(DateTime, nullable=True)
    is_active = Column(Boolean, default=True)

    # Summary metrics (populated when session ends)
    max_attendance = Column(Integer, default=0)
    avg_attendance = Column(Float, default=0.0)
    avg_occupancy = Column(Float, default=0.0)
    total_entries = Column(Integer, default=0)
    total_exits = Column(Integer, default=0)
    total_unique_persons = Column(Integer, default=0)
    teacher_present_pct = Column(Float, default=0.0)
    avg_engagement = Column(Float, default=0.0)
    classroom_capacity = Column(Integer, default=40)

    # Relationships
    metric_snapshots = relationship("MetricSnapshot", back_populates="session", cascade="all, delete-orphan")
    attendance_records = relationship("AttendanceRecord", back_populates="session", cascade="all, delete-orphan")
    engagement_snapshots = relationship("EngagementSnapshot", back_populates="session", cascade="all, delete-orphan")
    reports = relationship("Report", back_populates="session", cascade="all, delete-orphan")

    def to_dict(self) -> dict:
        return {
            "id": self.id,
            "started_at": self.started_at.isoformat() if self.started_at else None,
            "ended_at": self.ended_at.isoformat() if self.ended_at else None,
            "is_active": self.is_active,
            "max_attendance": self.max_attendance,
            "avg_attendance": round(self.avg_attendance, 1) if self.avg_attendance else 0,
            "avg_occupancy": round(self.avg_occupancy, 1) if self.avg_occupancy else 0,
            "total_entries": self.total_entries,
            "total_exits": self.total_exits,
            "total_unique_persons": self.total_unique_persons,
            "teacher_present_pct": round(self.teacher_present_pct, 1) if self.teacher_present_pct else 0,
            "avg_engagement": round(self.avg_engagement, 1) if self.avg_engagement else 0,
            "classroom_capacity": self.classroom_capacity,
        }


class MetricSnapshot(Base):
    """A timestamped snapshot of classroom metrics."""
    __tablename__ = "metric_snapshots"

    id = Column(Integer, primary_key=True, autoincrement=True)
    session_id = Column(Integer, ForeignKey("sessions.id"), nullable=False)
    timestamp = Column(DateTime, default=datetime.utcnow, nullable=False)

    student_count = Column(Integer, default=0)
    total_count = Column(Integer, default=0)
    occupancy_percentage = Column(Float, default=0.0)
    teacher_present = Column(Boolean, default=False)
    chairs_detected = Column(Integer, default=0)
    fps = Column(Float, default=0.0)
    latency_ms = Column(Float, default=0.0)

    session = relationship("Session", back_populates="metric_snapshots")

    def to_dict(self) -> dict:
        return {
            "id": self.id,
            "timestamp": self.timestamp.isoformat() if self.timestamp else None,
            "student_count": self.student_count,
            "total_count": self.total_count,
            "occupancy_percentage": round(self.occupancy_percentage, 1),
            "teacher_present": self.teacher_present,
            "chairs_detected": self.chairs_detected,
            "fps": round(self.fps, 1),
            "latency_ms": round(self.latency_ms, 1),
        }


class AttendanceRecord(Base):
    """Attendance record for a tracked person (uses anonymous track IDs)."""
    __tablename__ = "attendance_records"

    id = Column(Integer, primary_key=True, autoincrement=True)
    session_id = Column(Integer, ForeignKey("sessions.id"), nullable=False)
    track_id = Column(Integer, nullable=False)
    entered_at = Column(DateTime, nullable=False)
    exited_at = Column(DateTime, nullable=True)
    is_teacher = Column(Boolean, default=False)
    duration_seconds = Column(Float, default=0.0)

    session = relationship("Session", back_populates="attendance_records")

    def to_dict(self) -> dict:
        return {
            "id": self.id,
            "track_id": self.track_id,
            "entered_at": self.entered_at.isoformat() if self.entered_at else None,
            "exited_at": self.exited_at.isoformat() if self.exited_at else None,
            "is_teacher": self.is_teacher,
            "duration_seconds": round(self.duration_seconds, 1),
        }


class EngagementSnapshot(Base):
    """A timestamped snapshot of engagement estimates."""
    __tablename__ = "engagement_snapshots"

    id = Column(Integer, primary_key=True, autoincrement=True)
    session_id = Column(Integer, ForeignKey("sessions.id"), nullable=False)
    timestamp = Column(DateTime, default=datetime.utcnow, nullable=False)

    engagement_percentage = Column(Float, default=0.0)
    activity_level = Column(String(20), default="Unknown")
    attention_estimate = Column(String(20), default="Unknown")
    movement_score = Column(Float, default=0.0)
    standing_count = Column(Integer, default=0)
    sitting_count = Column(Integer, default=0)

    session = relationship("Session", back_populates="engagement_snapshots")

    def to_dict(self) -> dict:
        return {
            "id": self.id,
            "timestamp": self.timestamp.isoformat() if self.timestamp else None,
            "engagement_percentage": round(self.engagement_percentage, 1),
            "activity_level": self.activity_level,
            "attention_estimate": self.attention_estimate,
            "movement_score": round(self.movement_score, 1),
            "standing_count": self.standing_count,
            "sitting_count": self.sitting_count,
        }


class Report(Base):
    """A generated AI report for a session."""
    __tablename__ = "reports"

    id = Column(Integer, primary_key=True, autoincrement=True)
    session_id = Column(Integer, ForeignKey("sessions.id"), nullable=False)
    created_at = Column(DateTime, default=datetime.utcnow, nullable=False)
    title = Column(String(200), default="Classroom Report")
    report_type = Column(String(50), default="inspection")  # inspection, attendance, summary

    # AI-generated content
    summary_text = Column(Text, default="")
    insights_text = Column(Text, default="")
    recommendations_text = Column(Text, default="")
    full_html = Column(Text, default="")

    # Metrics snapshot
    metrics_json = Column(JSON, nullable=True)

    session = relationship("Session", back_populates="reports")

    def to_dict(self) -> dict:
        return {
            "id": self.id,
            "session_id": self.session_id,
            "created_at": self.created_at.isoformat() if self.created_at else None,
            "title": self.title,
            "report_type": self.report_type,
            "summary_text": self.summary_text,
            "insights_text": self.insights_text,
            "recommendations_text": self.recommendations_text,
            "full_html": self.full_html,
            "metrics_json": self.metrics_json,
        }
