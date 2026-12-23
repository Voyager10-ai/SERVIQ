import uuid
from datetime import datetime, timezone

from typing import Optional

from sqlalchemy import String, Boolean, DateTime, ForeignKey
from sqlalchemy.orm import Mapped, mapped_column, relationship

from app.database import Base


class User(Base):
    __tablename__ = "users"

    id: Mapped[str] = mapped_column(
        String(36), primary_key=True, default=lambda: str(uuid.uuid4())
    )
    full_name: Mapped[str] = mapped_column(String(100))
    email: Mapped[str] = mapped_column(String(255), unique=True, index=True)
    hashed_password: Mapped[str] = mapped_column(String(255))
    is_active: Mapped[bool] = mapped_column(Boolean, default=True)
    has_onboarded: Mapped[bool] = mapped_column(Boolean, default=False)
    role: Mapped[str] = mapped_column(String(50), default="owner")
    employee_id: Mapped[Optional[str]] = mapped_column(String(50), nullable=True)
    restaurant_id: Mapped[Optional[str]] = mapped_column(
        String(36), ForeignKey("restaurants.id", ondelete="SET NULL"), nullable=True
    )
    kitchen_station_id: Mapped[Optional[str]] = mapped_column(
        String(36), ForeignKey("kitchen_stations.id", ondelete="SET NULL"), nullable=True
    )
    reset_token: Mapped[Optional[str]] = mapped_column(String(500), nullable=True)
    reset_token_expires: Mapped[Optional[datetime]] = mapped_column(
        DateTime(timezone=True), nullable=True
    )
    created_at: Mapped[datetime] = mapped_column(
        DateTime(timezone=True), default=lambda: datetime.now(timezone.utc)
    )
    updated_at: Mapped[datetime] = mapped_column(
        DateTime(timezone=True),
        default=lambda: datetime.now(timezone.utc),
        onupdate=lambda: datetime.now(timezone.utc),
    )

    restaurant: Mapped["Restaurant"] = relationship(
        "Restaurant", back_populates="owner", uselist=False, foreign_keys="[Restaurant.user_id]", cascade="all, delete-orphan"
    )
