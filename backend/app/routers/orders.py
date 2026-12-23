from typing import Optional, List
import asyncio
from fastapi import APIRouter, Depends, Query, HTTPException, status
from pydantic import BaseModel
from sqlalchemy.orm import Session

from app.database import get_db
from app.models.user import User
from app.models.restaurant import Restaurant
from app.routers.auth import get_current_user
from app.repositories.order_repository import OrderRepository
from app.services.order_service import OrderService
from app.services.websocket_service import ws_manager

router = APIRouter(prefix="/orders", tags=["Orders & Waiter Management"])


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


def _broadcast(restaurant_id: str, event_type: str, data: dict):
    try:
        loop = asyncio.get_running_loop()
        loop.create_task(ws_manager.broadcast_to_restaurant(restaurant_id, event_type, data))
    except RuntimeError:
        asyncio.run(ws_manager.broadcast_to_restaurant(restaurant_id, event_type, data))


class CreateOrderRequest(BaseModel):
    table_id: str
    notes: Optional[str] = None
    guest_count: Optional[int] = None
    priority: Optional[str] = "normal"
    idempotency_key: Optional[str] = None


class AddOrderItemRequest(BaseModel):
    dish_id: str
    quantity: int = 1
    special_instructions: Optional[str] = None


class UpdateOrderItemRequest(BaseModel):
    quantity: Optional[int] = None
    special_instructions: Optional[str] = None


class UpdateOrderStatusRequest(BaseModel):
    status: str
    event_note: Optional[str] = None


@router.get("/active")
def list_active_orders(
    current_user: User = Depends(get_current_user),
    db: Session = Depends(get_db)
):
    restaurant = get_user_restaurant(current_user, db)
    active_statuses = ["Waiting for Order", "Order Confirmed", "Accepted", "Preparing", "Ready", "Serving", "Dining", "Bill Requested"]
    orders = OrderRepository.get_orders_by_restaurant(
        db=db,
        restaurant_id=restaurant.id,
        status_filter=None,
        skip=0,
        limit=100
    )
    filtered = [o for o in orders if o.status in active_statuses]
    return {
        "status": "success",
        "count": len(filtered),
        "orders": [OrderService.format_order_response(o)["order"] for o in filtered]
    }


@router.get("/delayed")
def list_delayed_orders(
    current_user: User = Depends(get_current_user),
    db: Session = Depends(get_db)
):
    from datetime import datetime, timezone
    restaurant = get_user_restaurant(current_user, db)
    orders = OrderRepository.get_orders_by_restaurant(
        db=db,
        restaurant_id=restaurant.id,
        skip=0,
        limit=100
    )
    now = datetime.now(timezone.utc)
    delayed_list = []

    for o in orders:
        if o.status in ["Preparing", "Accepted", "Waiting for Order", "Order Confirmed"]:
            ref_time = o.preparation_started_at or o.accepted_at or o.confirmed_at or o.created_at
            if ref_time:
                if ref_time.tzinfo is None:
                    ref_time = ref_time.replace(tzinfo=timezone.utc)
                mins = int((now - ref_time).total_seconds() / 60)
                if mins >= 25:
                    resp = OrderService.format_order_response(o)["order"]
                    resp["waiting_minutes"] = mins
                    delayed_list.append(resp)

    return {
        "status": "success",
        "count": len(delayed_list),
        "orders": delayed_list
    }


@router.get("")
def list_orders(
    status: Optional[str] = None,
    table_id: Optional[str] = None,
    waiter_id: Optional[str] = None,
    skip: int = Query(0, ge=0),
    limit: int = Query(50, ge=1, le=100),
    current_user: User = Depends(get_current_user),
    db: Session = Depends(get_db)
):
    restaurant = get_user_restaurant(current_user, db)
    orders = OrderRepository.get_orders_by_restaurant(
        db=db,
        restaurant_id=restaurant.id,
        status_filter=status,
        table_id=table_id,
        waiter_id=waiter_id,
        skip=skip,
        limit=limit
    )
    return {
        "status": "success",
        "orders": [OrderService.format_order_response(o)["order"] for o in orders]
    }


@router.post("")
def create_order(
    req: CreateOrderRequest,
    current_user: User = Depends(get_current_user),
    db: Session = Depends(get_db)
):
    restaurant = get_user_restaurant(current_user, db)
    res = OrderService.get_or_create_active_order(
        db=db,
        restaurant_id=restaurant.id,
        table_id=req.table_id,
        waiter_id=current_user.id,
        notes=req.notes
    )
    _broadcast(res["order"]["restaurant_id"], "order.created", res["order"])
    return res


@router.get("/{id}")
def get_order_by_id(
    id: str,
    current_user: User = Depends(get_current_user),
    db: Session = Depends(get_db)
):
    order = OrderRepository.get_order_by_id(db, id)
    if not order:
        raise HTTPException(status_code=404, detail="Order not found.")
    return OrderService.format_order_response(order)


@router.post("/{id}/items")
def add_item_to_order(
    id: str,
    req: AddOrderItemRequest,
    current_user: User = Depends(get_current_user),
    db: Session = Depends(get_db)
):
    res = OrderService.add_item_to_order(
        db=db,
        order_id=id,
        dish_id=req.dish_id,
        quantity=req.quantity,
        special_instructions=req.special_instructions
    )
    _broadcast(res["order"]["restaurant_id"], "order.updated", res["order"])
    return res


@router.put("/{id}/items/{item_id}")
def update_order_item(
    id: str,
    item_id: str,
    req: UpdateOrderItemRequest,
    current_user: User = Depends(get_current_user),
    db: Session = Depends(get_db)
):
    res = OrderService.update_order_item(
        db=db,
        order_id=id,
        item_id=item_id,
        quantity=req.quantity,
        special_instructions=req.special_instructions
    )
    _broadcast(res["order"]["restaurant_id"], "order.updated", res["order"])
    return res


@router.delete("/{id}/items/{item_id}")
def delete_order_item(
    id: str,
    item_id: str,
    current_user: User = Depends(get_current_user),
    db: Session = Depends(get_db)
):
    res = OrderService.remove_order_item(
        db=db,
        order_id=id,
        item_id=item_id
    )
    _broadcast(res["order"]["restaurant_id"], "order.updated", res["order"])
    return res


class SendWhatsAppBillRequest(BaseModel):
    phone: str


@router.patch("/{id}/status")
def update_order_status(
    id: str,
    req: UpdateOrderStatusRequest,
    current_user: User = Depends(get_current_user),
    db: Session = Depends(get_db)
):
    res = OrderService.update_status(
        db=db,
        order_id=id,
        status=req.status,
        event_note=req.event_note
    )
    # Broadcast event over WebSocket
    event_name = "order.created" if req.status in ["Order Confirmed", "Confirmed"] else "order.updated"
    _broadcast(res["order"]["restaurant_id"], event_name, res["order"])
    return res


@router.post("/{id}/send-whatsapp")
def send_whatsapp_bill(
    id: str,
    req: SendWhatsAppBillRequest,
    current_user: User = Depends(get_current_user),
    db: Session = Depends(get_db)
):
    return OrderService.send_whatsapp_bill(
        db=db,
        order_id=id,
        phone=req.phone
    )


@router.post("/{id}/auto-dispatch")
def auto_dispatch_pdf_and_whatsapp(
    id: str,
    req: SendWhatsAppBillRequest,
    current_user: User = Depends(get_current_user),
    db: Session = Depends(get_db)
):
    return OrderService.auto_dispatch_pdf_and_whatsapp(
        db=db,
        order_id=id,
        phone=req.phone
    )


@router.post("/{id}/items/{item_id}/serve")
def serve_order_item(
    id: str,
    item_id: str,
    current_user: User = Depends(get_current_user),
    db: Session = Depends(get_db)
):
    res = OrderService.serve_item(db=db, order_id=id, item_id=item_id)
    _broadcast(res["order"]["restaurant_id"], "order.updated", res["order"])
    return res


@router.get("/{id}/timeline")
def get_order_timeline(
    id: str,
    current_user: User = Depends(get_current_user),
    db: Session = Depends(get_db)
):
    order_res = OrderService.get_order_by_id(db, id)
    return {
        "status": "success",
        "order_id": id,
        "timeline": order_res["order"]["timeline"]
    }


@router.get("/{id}/pdf")
def get_order_pdf_document(
    id: str,
    db: Session = Depends(get_db)
):
    import os
    from fastapi.responses import FileResponse
    from app.models.order import Order
    from app.services.pdf_service import PDFService

    order = db.query(Order).filter(Order.id == id).first()
    if not order:
        raise HTTPException(status_code=404, detail="Order not found.")

    pdf_rel_path = PDFService.generate_bill_pdf(order)
    filename = os.path.basename(pdf_rel_path)

    # Resolve absolute path on disk
    base_dir = os.path.dirname(os.path.dirname(os.path.dirname(__file__)))
    file_path = os.path.join(base_dir, "uploads", "receipts", filename)
    if not os.path.exists(file_path):
        file_path = os.path.join("uploads", "receipts", filename)

    if not os.path.exists(file_path):
        raise HTTPException(status_code=404, detail="PDF bill receipt file not found.")

    return FileResponse(
        file_path,
        media_type="application/pdf",
        headers={"Content-Disposition": f"inline; filename={filename}"}
    )
