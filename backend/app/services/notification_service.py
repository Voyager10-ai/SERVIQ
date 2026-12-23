from typing import Optional, Dict, Any, List
import asyncio
from sqlalchemy.orm import Session
from datetime import datetime, timezone

from app.models.notification import Notification
from app.repositories.notification_repository import NotificationRepository
from app.services.websocket_service import ws_manager


class NotificationService:
    @staticmethod
    def _broadcast_notification(notif: Notification):
        payload = {
            "event": "NOTIFICATION_CREATED",
            "timestamp": notif.created_at.isoformat() if notif.created_at else datetime.now(timezone.utc).isoformat(),
            "restaurant_id": notif.restaurant_id,
            "table_id": notif.table_id,
            "order_id": notif.order_id,
            "data": {
                "id": notif.id,
                "type": notif.type,
                "role_target": notif.role_target,
                "user_id": notif.user_id,
                "title": notif.title,
                "message": notif.message,
                "is_read": notif.is_read,
                "created_at": notif.created_at.isoformat() if notif.created_at else None,
            }
        }
        try:
            loop = asyncio.get_running_loop()
            loop.create_task(ws_manager.broadcast_to_restaurant(notif.restaurant_id, "NOTIFICATION_CREATED", payload))
        except RuntimeError:
            asyncio.run(ws_manager.broadcast_to_restaurant(notif.restaurant_id, "NOTIFICATION_CREATED", payload))

    @staticmethod
    def notify(
        db: Session,
        restaurant_id: str,
        type: str,
        title: str,
        message: str,
        role_target: str = "all",
        user_id: Optional[str] = None,
        order_id: Optional[str] = None,
        table_id: Optional[str] = None,
    ) -> Notification:
        notif = NotificationRepository.create_notification(
            db=db,
            restaurant_id=restaurant_id,
            type=type,
            title=title,
            message=message,
            role_target=role_target,
            user_id=user_id,
            order_id=order_id,
            table_id=table_id,
        )
        NotificationService._broadcast_notification(notif)
        return notif

    @staticmethod
    def format_notification(notif: Notification) -> Dict[str, Any]:
        return {
            "id": notif.id,
            "restaurant_id": notif.restaurant_id,
            "user_id": notif.user_id,
            "role_target": notif.role_target,
            "type": notif.type,
            "title": notif.title,
            "message": notif.message,
            "is_read": notif.is_read,
            "order_id": notif.order_id,
            "table_id": notif.table_id,
            "created_at": notif.created_at.isoformat() if notif.created_at else None,
        }
