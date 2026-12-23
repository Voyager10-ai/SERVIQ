from typing import Optional, List
from fastapi import APIRouter, Depends, Query, HTTPException, status
from sqlalchemy.orm import Session

from app.database import get_db
from app.models.user import User
from app.models.restaurant import Restaurant
from app.utils.dependencies import get_current_user
from app.utils.permissions import check_user_role
from app.utils.security import verify_password, create_access_token
from app.schemas.kitchen import (
    KitchenStationCreate,
    KitchenStationUpdate,
    KitchenStationResponse,
    AcceptOrderRequest,
    CancelOrderRequest,
    CancelItemRequest,
    UpdatePriorityRequest,
    UpdateItemStatusRequest,
    KitchenLoginRequest,
)
from app.repositories.kitchen_repository import KitchenRepository
from app.services.kitchen_service import KitchenService
from app.services.order_service import OrderService

router = APIRouter(tags=["Kitchen Display System (KDS)"])


def get_user_restaurant(current_user: User, db: Session) -> Restaurant:
    restaurant = None
    if current_user.restaurant_id:
        restaurant = db.query(Restaurant).filter(Restaurant.id == current_user.restaurant_id).first()
    if not restaurant:
        restaurant = db.query(Restaurant).filter(Restaurant.user_id == current_user.id).first()
    if not restaurant:
        restaurant = db.query(Restaurant).first()
    if not restaurant:
        raise HTTPException(status_code=status.HTTP_404_NOT_FOUND, detail="No active restaurant found.")
    return restaurant


# --- KDS Kitchen Authentication ---
@router.post("/kitchen/login")
def kitchen_login(req: KitchenLoginRequest, db: Session = Depends(get_db)):
    user = db.query(User).filter(User.employee_id == req.employee_id).first()
    if not user:
        # Fallback to email search if full email passed
        user = db.query(User).filter(User.email == req.employee_id).first()

    if not user or not verify_password(req.password, user.hashed_password):
        raise HTTPException(status_code=401, detail="Invalid Employee ID / Email or Password.")

    if not user.is_active:
        raise HTTPException(status_code=403, detail="User account is deactivated.")

    # Update station if provided
    if req.station_id:
        user.kitchen_station_id = req.station_id
        db.commit()

    token = create_access_token({"sub": user.id})

    # Get user's restaurant
    restaurant = get_user_restaurant(user, db)

    return {
        "status": "success",
        "access_token": token,
        "token_type": "bearer",
        "user": {
            "id": user.id,
            "full_name": user.full_name,
            "email": user.email,
            "employee_id": user.employee_id or f"EMP-{user.id[:6].upper()}",
            "role": user.role or "kitchen_staff",
            "restaurant_id": restaurant.id,
            "restaurant_name": restaurant.restaurant_name,
            "kitchen_station_id": user.kitchen_station_id
        }
    }


# --- KDS Orders APIs ---
@router.get("/kitchen/orders")
def get_kitchen_orders(
    station_id: Optional[str] = None,
    priority: Optional[str] = None,
    sort_by: str = Query("oldest", pattern="^(oldest|newest|priority|table)$"),
    current_user: User = Depends(get_current_user),
    db: Session = Depends(get_db)
):
    restaurant = get_user_restaurant(current_user, db)
    orders = KitchenService.get_active_kitchen_orders(
        db=db,
        restaurant_id=restaurant.id,
        station_id=station_id,
        priority_filter=priority,
        sort_by=sort_by
    )
    return {
        "status": "success",
        "count": len(orders),
        "orders": orders
    }


@router.get("/kitchen/orders/active")
def get_active_orders(
    station_id: Optional[str] = None,
    current_user: User = Depends(get_current_user),
    db: Session = Depends(get_db)
):
    restaurant = get_user_restaurant(current_user, db)
    orders = KitchenService.get_active_kitchen_orders(
        db=db,
        restaurant_id=restaurant.id,
        station_id=station_id
    )
    return {"status": "success", "orders": orders}


@router.get("/kitchen/orders/ready")
def get_ready_orders(
    current_user: User = Depends(get_current_user),
    db: Session = Depends(get_db)
):
    restaurant = get_user_restaurant(current_user, db)
    orders = KitchenRepository.get_kitchen_orders(
        db=db,
        restaurant_id=restaurant.id,
        statuses=["Ready"]
    )
    return {
        "status": "success",
        "orders": [OrderService.format_order_response(o)["order"] for o in orders]
    }


# --- Order Action Endpoints ---
@router.post("/orders/{id}/accept")
def accept_order(
    id: str,
    current_user: User = Depends(get_current_user),
    db: Session = Depends(get_db)
):
    return KitchenService.accept_order(db=db, order_id=id, current_user=current_user)


@router.post("/orders/{id}/start-preparing")
def start_preparing(
    id: str,
    current_user: User = Depends(get_current_user),
    db: Session = Depends(get_db)
):
    return KitchenService.start_preparing(db=db, order_id=id, current_user=current_user)


@router.post("/orders/{id}/ready")
def mark_order_ready(
    id: str,
    current_user: User = Depends(get_current_user),
    db: Session = Depends(get_db)
):
    return KitchenService.mark_order_ready(db=db, order_id=id, current_user=current_user)


@router.post("/orders/{id}/cancel")
def cancel_order(
    id: str,
    req: CancelOrderRequest,
    current_user: User = Depends(get_current_user),
    db: Session = Depends(get_db)
):
    return KitchenService.cancel_order(db=db, order_id=id, reason=req.reason, current_user=current_user)


@router.patch("/orders/{id}/priority")
def update_priority(
    id: str,
    req: UpdatePriorityRequest,
    current_user: User = Depends(get_current_user),
    db: Session = Depends(get_db)
):
    # Check permissions for urgent priority
    if req.priority == "urgent" and not check_user_role(current_user, ["owner", "manager", "kitchen_manager"]):
        raise HTTPException(
            status_code=status.HTTP_403_FORBIDDEN,
            detail="Setting urgent priority requires Kitchen Manager or Manager permissions."
        )
    return KitchenService.update_priority(db=db, order_id=id, priority=req.priority, current_user=current_user)


# --- Order Item Endpoints ---
@router.patch("/order-items/{id}")
def update_item_status(
    id: str,
    req: UpdateItemStatusRequest,
    order_id: str = Query(...),
    current_user: User = Depends(get_current_user),
    db: Session = Depends(get_db)
):
    return KitchenService.update_item_status(
        db=db,
        order_id=order_id,
        item_id=id,
        item_status=req.status,
        current_user=current_user
    )


@router.post("/order-items/{id}/ready")
def mark_item_ready(
    id: str,
    order_id: str = Query(...),
    current_user: User = Depends(get_current_user),
    db: Session = Depends(get_db)
):
    return KitchenService.update_item_status(
        db=db,
        order_id=order_id,
        item_id=id,
        item_status="Ready",
        current_user=current_user
    )


@router.post("/order-items/{id}/cancel")
def cancel_item(
    id: str,
    req: CancelItemRequest,
    order_id: str = Query(...),
    current_user: User = Depends(get_current_user),
    db: Session = Depends(get_db)
):
    return KitchenService.cancel_item(
        db=db,
        order_id=order_id,
        item_id=id,
        reason=req.reason,
        current_user=current_user
    )


# --- Kitchen Stations APIs ---
@router.get("/kitchen/stations")
def list_kitchen_stations(
    current_user: User = Depends(get_current_user),
    db: Session = Depends(get_db)
):
    restaurant = get_user_restaurant(current_user, db)
    stations = KitchenRepository.get_stations_by_restaurant(db, restaurant.id)
    return {"status": "success", "stations": stations}


@router.post("/kitchen/stations")
def create_kitchen_station(
    req: KitchenStationCreate,
    current_user: User = Depends(get_current_user),
    db: Session = Depends(get_db)
):
    restaurant = get_user_restaurant(current_user, db)
    station = KitchenRepository.create_station(
        db=db,
        restaurant_id=restaurant.id,
        name=req.name,
        description=req.description,
        is_active=req.is_active
    )
    return {"status": "success", "station": station}


@router.put("/kitchen/stations/{id}")
def update_kitchen_station(
    id: str,
    req: KitchenStationUpdate,
    current_user: User = Depends(get_current_user),
    db: Session = Depends(get_db)
):
    station = KitchenRepository.update_station(
        db=db,
        station_id=id,
        name=req.name,
        description=req.description,
        is_active=req.is_active
    )
    if not station:
        raise HTTPException(status_code=404, detail="Kitchen Station not found.")
    return {"status": "success", "station": station}


@router.delete("/kitchen/stations/{id}")
def delete_kitchen_station(
    id: str,
    current_user: User = Depends(get_current_user),
    db: Session = Depends(get_db)
):
    success = KitchenRepository.delete_station(db, id)
    if not success:
        raise HTTPException(status_code=404, detail="Kitchen Station not found.")
    return {"status": "success", "message": "Kitchen station deleted successfully."}
