import asyncio
from datetime import datetime, timezone
from typing import Optional, Dict, Any, List
from sqlalchemy.orm import Session
from sqlalchemy import desc

from app.models.operational_alert import OperationalAlert
from app.services.websocket_service import ws_manager


class AlertService:
    @staticmethod
    def create_or_update_alert(
        db: Session,
        restaurant_id: str,
        alert_type: str,
        priority: str,
        title: str,
        message: str,
        related_table_id: Optional[str] = None,
        related_order_id: Optional[str] = None,
        related_user_id: Optional[str] = None,
    ) -> OperationalAlert:
        """
        Deduplicates operational alerts: if an unresolved alert with the same type and related_order_id or related_table_id
        exists, update its timestamp and message instead of creating a duplicate.
        """
        query = db.query(OperationalAlert).filter(
            OperationalAlert.restaurant_id == restaurant_id,
            OperationalAlert.type == alert_type,
            OperationalAlert.is_resolved == False,
        )

        if related_order_id:
            query = query.filter(OperationalAlert.related_order_id == related_order_id)
        elif related_table_id:
            query = query.filter(OperationalAlert.related_table_id == related_table_id)

        existing_alert = query.first()

        now = datetime.now(timezone.utc)

        if existing_alert:
            existing_alert.message = message
            existing_alert.priority = priority
            existing_alert.title = title
            existing_alert.created_at = now
            existing_alert.is_read = False
            db.commit()
            db.refresh(existing_alert)
            alert_obj = existing_alert
        else:
            new_alert = OperationalAlert(
                restaurant_id=restaurant_id,
                type=alert_type,
                priority=priority,
                title=title,
                message=message,
                related_table_id=related_table_id,
                related_order_id=related_order_id,
                related_user_id=related_user_id,
                created_at=now,
            )
            db.add(new_alert)
            db.commit()
            db.refresh(new_alert)
            alert_obj = new_alert

        # Broadcast real-time WebSocket alert event
        try:
            loop = asyncio.get_event_loop()
            if loop.is_running():
                asyncio.create_task(
                    ws_manager.broadcast({
                        "event": "ALERT_CREATED",
                        "alert_id": alert_obj.id,
                        "restaurant_id": restaurant_id,
                        "type": alert_obj.type,
                        "priority": alert_obj.priority,
                        "title": alert_obj.title,
                        "message": alert_obj.message,
                        "related_table_id": alert_obj.related_table_id,
                        "related_order_id": alert_obj.related_order_id,
                        "timestamp": now.isoformat()
                    })
                )
        except Exception:
            pass

        return alert_obj

    @staticmethod
    def resolve_alert(db: Session, alert_id: str, resolver_user_id: str) -> Optional[OperationalAlert]:
        alert = db.query(OperationalAlert).filter(OperationalAlert.id == alert_id).first()
        if not alert:
            return None

        now = datetime.now(timezone.utc)
        alert.is_resolved = True
        alert.resolved_at = now
        alert.resolved_by = resolver_user_id
        db.commit()
        db.refresh(alert)

        try:
            loop = asyncio.get_event_loop()
            if loop.is_running():
                asyncio.create_task(
                    ws_manager.broadcast({
                        "event": "ALERT_RESOLVED",
                        "alert_id": alert.id,
                        "restaurant_id": alert.restaurant_id,
                        "resolved_by": resolver_user_id,
                        "timestamp": now.isoformat()
                    })
                )
        except Exception:
            pass

        return alert

    @staticmethod
    def format_alert_response(alert: OperationalAlert) -> Dict[str, Any]:
        return {
            "id": alert.id,
            "restaurant_id": alert.restaurant_id,
            "type": alert.type,
            "priority": alert.priority,
            "title": alert.title,
            "message": alert.message,
            "related_table_id": alert.related_table_id,
            "table_number": alert.table.table_number if alert.table else None,
            "related_order_id": alert.related_order_id,
            "order_number": getattr(alert.order, "order_number", None) if alert.order else None,
            "related_user_id": alert.related_user_id,
            "user_name": alert.user.full_name if alert.user else None,
            "is_read": alert.is_read,
            "is_resolved": alert.is_resolved,
            "created_at": alert.created_at.isoformat() if alert.created_at else None,
            "resolved_at": alert.resolved_at.isoformat() if alert.resolved_at else None,
        }
