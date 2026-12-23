import uuid
from datetime import datetime, timezone
from typing import Optional

from sqlalchemy import String, Float, Text, DateTime, ForeignKey
from sqlalchemy.orm import Mapped, mapped_column, relationship

from app.database import Base


class Review(Base):
    __tablename__ = "reviews"

    id: Mapped[str] = mapped_column(
        String(36), primary_key=True, default=lambda: str(uuid.uuid4())
    )
    dish_id: Mapped[str] = mapped_column(
        String(36), ForeignKey("dishes.id", ondelete="CASCADE"), index=True
    )
    customer_name: Mapped[str] = mapped_column(String(100), default="Verified Diner")
    rating: Mapped[float] = mapped_column(Float, default=5.0)
    review: Mapped[Optional[str]] = mapped_column(Text, nullable=True)
    owner_reply: Mapped[Optional[str]] = mapped_column(Text, nullable=True)
    created_at: Mapped[datetime] = mapped_column(
        DateTime(timezone=True), default=lambda: datetime.now(timezone.utc)
    )

    dish: Mapped["Dish"] = relationship("Dish", back_populates="reviews")
