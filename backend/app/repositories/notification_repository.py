from typing import Optional, List
from sqlalchemy.orm import Session
from sqlalchemy import desc, or_

from app.models.notification import Notification


class NotificationRepository:
    @staticmethod
    def create_notification(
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
        notif = Notification(
            restaurant_id=restaurant_id,
            user_id=user_id,
            role_target=role_target,
            type=type,
            title=title,
            message=message,
            order_id=order_id,
            table_id=table_id,
            is_read=False
        )
        db.add(notif)
        db.commit()
        db.refresh(notif)
        return notif

    @staticmethod
    def get_user_notifications(
        db: Session,
        restaurant_id: str,
        user_id: Optional[str] = None,
        user_role: Optional[str] = None,
        unread_only: bool = False,
        limit: int = 50
    ) -> List[Notification]:
        query = db.query(Notification).filter(Notification.restaurant_id == restaurant_id)

        if user_id or user_role:
            filters = [Notification.role_target == "all"]
            if user_id:
                filters.append(Notification.user_id == user_id)
            if user_role:
                filters.append(Notification.role_target == user_role.lower())
            query = query.filter(or_(*filters))

        if unread_only:
            query = query.filter(Notification.is_read == False)

        return query.order_by(desc(Notification.created_at)).limit(limit).all()

    @staticmethod
    def mark_read(db: Session, notification_id: str) -> Optional[Notification]:
        notif = db.query(Notification).filter(Notification.id == notification_id).first()
        if notif:
            notif.is_read = True
            db.commit()
            db.refresh(notif)
        return notif

    @staticmethod
    def mark_all_read(db: Session, restaurant_id: str, user_id: Optional[str] = None) -> int:
        query = db.query(Notification).filter(
            Notification.restaurant_id == restaurant_id,
            Notification.is_read == False
        )
        if user_id:
            query = query.filter(or_(Notification.user_id == user_id, Notification.role_target == "all"))
        updated_count = query.update({Notification.is_read: True}, synchronize_session=False)
        db.commit()
        return updated_count
