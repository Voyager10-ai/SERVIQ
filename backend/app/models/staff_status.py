import uuid
from datetime import datetime, timezone
from sqlalchemy import Column, String, DateTime, ForeignKey, Integer
from sqlalchemy.orm import relationship

from app.database import Base


class StaffStatus(Base):
    __tablename__ = "staff_statuses"

    id = Column(String(36), primary_key=True, default=lambda: str(uuid.uuid4()))
    user_id = Column(String(36), ForeignKey("users.id"), nullable=False, unique=True)
    restaurant_id = Column(String(36), ForeignKey("restaurants.id"), nullable=False)
    status = Column(String(20), default="AVAILABLE")  # OFFLINE, AVAILABLE, ON_DUTY, ON_BREAK, BUSY, OFF_SHIFT
    break_requested_at = Column(DateTime, nullable=True)
    updated_at = Column(DateTime, default=lambda: datetime.now(timezone.utc), onupdate=lambda: datetime.now(timezone.utc))

    user = relationship("User", backref="staff_status")
    restaurant = relationship("Restaurant", backref="staff_statuses")
