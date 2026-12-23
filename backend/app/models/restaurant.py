import uuid
from datetime import datetime, timezone

from typing import Optional

from sqlalchemy import String, DateTime, ForeignKey, Time
from sqlalchemy.orm import Mapped, mapped_column, relationship

from app.database import Base


class Restaurant(Base):
    __tablename__ = "restaurants"

    id: Mapped[str] = mapped_column(
        String(36), primary_key=True, default=lambda: str(uuid.uuid4())
    )
    user_id: Mapped[str] = mapped_column(
        String(36), ForeignKey("users.id", ondelete="CASCADE"), unique=True, index=True
    )
    restaurant_name: Mapped[str] = mapped_column(String(200))
    restaurant_type: Mapped[str] = mapped_column(String(50))
    owner_name: Mapped[str] = mapped_column(String(100))
    email: Mapped[str] = mapped_column(String(255))
    phone: Mapped[str] = mapped_column(String(20))
    country: Mapped[str] = mapped_column(String(100))
    state: Mapped[str] = mapped_column(String(100))
    city: Mapped[str] = mapped_column(String(100))
    address: Mapped[str] = mapped_column(String(500))
    gst_number: Mapped[Optional[str]] = mapped_column(String(50), nullable=True)
    logo_url: Mapped[Optional[str]] = mapped_column(String(500), nullable=True)
    opening_time: Mapped[str] = mapped_column(String(10))
    closing_time: Mapped[str] = mapped_column(String(10))
    timezone: Mapped[str] = mapped_column(String(50))
    currency: Mapped[str] = mapped_column(String(10))
    operating_status: Mapped[str] = mapped_column(String(20), default="OPEN")
    created_at: Mapped[datetime] = mapped_column(
        DateTime(timezone=True), default=lambda: datetime.now(timezone.utc)
    )
    updated_at: Mapped[datetime] = mapped_column(
        DateTime(timezone=True),
        default=lambda: datetime.now(timezone.utc),
        onupdate=lambda: datetime.now(timezone.utc),
    )

    owner: Mapped["User"] = relationship("User", back_populates="restaurant", foreign_keys="[Restaurant.user_id]")
    floors: Mapped[list["Floor"]] = relationship("Floor", back_populates="restaurant", cascade="all, delete-orphan")
    tables: Mapped[list["Table"]] = relationship("Table", back_populates="restaurant", cascade="all, delete-orphan")
