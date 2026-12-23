from fastapi import APIRouter, Depends, HTTPException, status
from sqlalchemy.orm import Session
from app.database import get_db
from app.models.user import User
from app.models.restaurant import Restaurant
from app.models.table import Table
from app.models.order import Order
from app.routers.auth import get_current_user
from app.services.order_service import OrderService

router = APIRouter(prefix="/waiter", tags=["Waiter Dashboard"])


def get_user_restaurant(current_user: User, db: Session) -> Restaurant:
    restaurant = db.query(Restaurant).filter(Restaurant.user_id == current_user.id).first()
    if not restaurant:
        restaurant = db.query(Restaurant).first()
    if not restaurant:
        raise HTTPException(status_code=status.HTTP_404_NOT_FOUND, detail="No active restaurant found.")
    return restaurant


@router.get("/dashboard")
def get_waiter_dashboard(
    current_user: User = Depends(get_current_user),
    db: Session = Depends(get_db)
):
    restaurant = get_user_restaurant(current_user, db)
    restaurant_id = restaurant.id

    # Active tables count and floor breakdown
    tables = db.query(Table).filter(Table.restaurant_id == restaurant_id).all()
    active_tables_count = sum(1 for t in tables if t.status != "Available")

    # Orders statistics
    all_orders = db.query(Order).filter(Order.restaurant_id == restaurant_id).all()
    today_orders_count = len(all_orders)
    completed_orders_count = sum(1 for o in all_orders if o.status == "Completed")
    pending_bills_count = sum(1 for o in all_orders if o.status == "Bill Requested")

    # Active Orders List
    active_orders = [
        OrderService.format_order_response(o)["order"]
        for o in all_orders if o.status not in ["Completed", "Cancelled"]
    ]

    return {
        "status": "success",
        "waiter": {
            "id": current_user.id,
            "name": current_user.full_name,
            "email": current_user.email,
            "role": "Waiter",
            "employee_id": f"EMP-{current_user.id[:6].upper()}",
            "assigned_shift": "Morning Shift (09:00 AM - 05:00 PM)"
        },
        "metrics": {
            "orders_taken_today": today_orders_count,
            "active_tables_count": active_tables_count,
            "completed_orders_count": completed_orders_count,
            "pending_bills_count": pending_bills_count,
            "avg_order_time": "12 mins"
        },
        "active_orders": active_orders
    }
