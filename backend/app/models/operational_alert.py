import uuid
from datetime import datetime, timezone
from sqlalchemy import Column, String, DateTime, ForeignKey, Boolean
from sqlalchemy.orm import relationship

from app.database import Base


class OperationalAlert(Base):
    __tablename__ = "operational_alerts"

    id = Column(String(36), primary_key=True, default=lambda: str(uuid.uuid4()))
    restaurant_id = Column(String(36), ForeignKey("restaurants.id"), nullable=False)
    type = Column(String(50), nullable=False)  # ORDER_DELAYED, KITCHEN_STATION_DELAYED, BILL_REQUESTED, CLEANING_REQUIRED, DISH_UNAVAILABLE, ORDER_CANCELLED, WAITER_ASSISTANCE, KITCHEN_CONNECTION_LOST
    priority = Column(String(20), default="ATTENTION")  # INFO, ATTENTION, WARNING, CRITICAL
    title = Column(String(255), nullable=False)
    message = Column(String(500), nullable=False)
    related_table_id = Column(String(36), ForeignKey("tables.id"), nullable=True)
    related_order_id = Column(String(36), ForeignKey("orders.id"), nullable=True)
    related_user_id = Column(String(36), ForeignKey("users.id"), nullable=True)
    is_read = Column(Boolean, default=False)
    is_resolved = Column(Boolean, default=False)
    created_at = Column(DateTime, default=lambda: datetime.now(timezone.utc))
    resolved_at = Column(DateTime, nullable=True)
    resolved_by = Column(String(36), ForeignKey("users.id"), nullable=True)

    restaurant = relationship("Restaurant", backref="operational_alerts")
    table = relationship("Table", foreign_keys=[related_table_id])
    order = relationship("Order", foreign_keys=[related_order_id])
    user = relationship("User", foreign_keys=[related_user_id])
    resolver = relationship("User", foreign_keys=[resolved_by])
