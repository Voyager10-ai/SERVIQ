from typing import Optional, List
from fastapi import APIRouter, Depends, Query, HTTPException, status
from sqlalchemy.orm import Session

from app.database import get_db
from app.models.user import User
from app.routers.auth import get_current_user
from app.repositories.notification_repository import NotificationRepository
from app.services.notification_service import NotificationService

router = APIRouter(prefix="/notifications", tags=["Notifications Center"])


from app.models.restaurant import Restaurant

def get_user_restaurant_id(current_user: User, db: Session) -> str:
    if current_user.restaurant_id:
        return current_user.restaurant_id
    r = db.query(Restaurant).filter(Restaurant.user_id == current_user.id).first()
    if not r:
        r = db.query(Restaurant).first()
    if not r:
        raise HTTPException(status_code=status.HTTP_404_NOT_FOUND, detail="No active restaurant found.")
    return r.id


@router.get("")
def list_notifications(
    unread_only: bool = Query(False),
    limit: int = Query(50, ge=1, le=100),
    current_user: User = Depends(get_current_user),
    db: Session = Depends(get_db)
):
    restaurant_id = get_user_restaurant_id(current_user, db)
    notifs = NotificationRepository.get_user_notifications(
        db=db,
        restaurant_id=restaurant_id,
        user_id=current_user.id,
        user_role=current_user.role,
        unread_only=unread_only,
        limit=limit
    )
    unread_count = len([n for n in notifs if not n.is_read])
    return {
        "status": "success",
        "unread_count": unread_count,
        "notifications": [NotificationService.format_notification(n) for n in notifs]
    }


@router.patch("/{id}/read")
def mark_notification_read(
    id: str,
    current_user: User = Depends(get_current_user),
    db: Session = Depends(get_db)
):
    notif = NotificationRepository.mark_read(db, id)
    if not notif:
        raise HTTPException(status_code=404, detail="Notification not found.")
    return {
        "status": "success",
        "notification": NotificationService.format_notification(notif)
    }


@router.post("/read-all")
def mark_all_notifications_read(
    current_user: User = Depends(get_current_user),
    db: Session = Depends(get_db)
):
    restaurant_id = get_user_restaurant_id(current_user, db)
    count = NotificationRepository.mark_all_read(db, restaurant_id, current_user.id)
    return {
        "status": "success",
        "marked_read_count": count
    }
