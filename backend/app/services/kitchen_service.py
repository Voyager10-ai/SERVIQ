import asyncio
from datetime import datetime, timezone
from typing import Dict, Any, Optional, List
from sqlalchemy.orm import Session
from fastapi import HTTPException, status

from app.repositories.order_repository import OrderRepository
from app.repositories.kitchen_repository import KitchenRepository
from app.services.order_service import OrderService
from app.services.audit_service import AuditService
from app.services.websocket_service import ws_manager
from app.models.user import User


class KitchenService:

    @staticmethod
    def _broadcast_event(restaurant_id: str, event_type: str, order_data: dict):
        """Helper to run async WS broadcast from sync service code."""
        try:
            loop = asyncio.get_running_loop()
            loop.create_task(ws_manager.broadcast_to_restaurant(restaurant_id, event_type, order_data))
        except RuntimeError:
            asyncio.run(ws_manager.broadcast_to_restaurant(restaurant_id, event_type, order_data))

    @staticmethod
    def accept_order(db: Session, order_id: str, current_user: User) -> Dict[str, Any]:
        order = OrderRepository.get_order_by_id(db, order_id)
        if not order:
            raise HTTPException(status_code=404, detail="Order not found.")

        old_status = order.status
        order = OrderRepository.update_status(db, order_id, "Accepted", f"Accepted by {current_user.full_name}")

        AuditService.log_action(
            db=db,
            action="ACCEPT_ORDER",
            entity_type="Order",
            entity_id=order_id,
            user_id=current_user.id,
            old_value=old_status,
            new_value="Accepted"
        )

        res = OrderService.format_order_response(order)
        KitchenService._broadcast_event(order.restaurant_id, "order.accepted", res["order"])
        return res

    @staticmethod
    def start_preparing(db: Session, order_id: str, current_user: User) -> Dict[str, Any]:
        order = OrderRepository.get_order_by_id(db, order_id)
        if not order:
            raise HTTPException(status_code=404, detail="Order not found.")

        old_status = order.status
        order = OrderRepository.update_status(db, order_id, "Preparing", f"Preparation started by {current_user.full_name}")

        # Update items from Pending to Preparing
        for item in order.items:
            if item.status == "Pending":
                item.status = "Preparing"
        db.commit()

        AuditService.log_action(
            db=db,
            action="START_PREPARING",
            entity_type="Order",
            entity_id=order_id,
            user_id=current_user.id,
            old_value=old_status,
            new_value="Preparing"
        )

        res = OrderService.format_order_response(order)
        KitchenService._broadcast_event(order.restaurant_id, "order.preparing", res["order"])
        return res

    @staticmethod
    def mark_order_ready(db: Session, order_id: str, current_user: User) -> Dict[str, Any]:
        order = OrderRepository.get_order_by_id(db, order_id)
        if not order:
            raise HTTPException(status_code=404, detail="Order not found.")

        old_status = order.status
        order = OrderRepository.update_status(db, order_id, "Ready", f"Marked ready by {current_user.full_name}")

        # Update all active items to Ready
        for item in order.items:
            if item.status != "Cancelled":
                item.status = "Ready"
        db.commit()

        AuditService.log_action(
            db=db,
            action="MARK_ORDER_READY",
            entity_type="Order",
            entity_id=order_id,
            user_id=current_user.id,
            old_value=old_status,
            new_value="Ready"
        )

        res = OrderService.format_order_response(order)
        KitchenService._broadcast_event(order.restaurant_id, "order.ready", res["order"])
        return res

    @staticmethod
    def update_item_status(db: Session, order_id: str, item_id: str, item_status: str, current_user: User) -> Dict[str, Any]:
        order = OrderRepository.get_order_by_id(db, order_id)
        if not order:
            raise HTTPException(status_code=404, detail="Order not found.")

        item = OrderRepository.update_item(db, item_id, status=item_status)
        if not item:
            raise HTTPException(status_code=404, detail="Order item not found.")

        AuditService.log_action(
            db=db,
            action=f"UPDATE_ITEM_STATUS_{item_status.upper()}",
            entity_type="OrderItem",
            entity_id=item_id,
            user_id=current_user.id,
            new_value=item_status
        )

        # Check partial vs full completion
        all_ready = all(i.status in ["Ready", "Cancelled"] for i in order.items if i.status != "Cancelled")
        if all_ready and order.items and order.status != "Ready":
            order = OrderRepository.update_status(db, order_id, "Ready", "All items completed.")
            res = OrderService.format_order_response(order)
            KitchenService._broadcast_event(order.restaurant_id, "order.ready", res["order"])
            return res

        res = OrderService.format_order_response(order)
        KitchenService._broadcast_event(order.restaurant_id, "order.item_ready", res["order"])
        return res

    @staticmethod
    def cancel_order(db: Session, order_id: str, reason: str, current_user: User) -> Dict[str, Any]:
        order = OrderRepository.get_order_by_id(db, order_id)
        if not order:
            raise HTTPException(status_code=404, detail="Order not found.")

        old_status = order.status
        order.cancellation_reason = reason
        order.cancelled_at = datetime.now(timezone.utc)
        order = OrderRepository.update_status(db, order_id, "Cancelled", f"Cancelled: {reason}")

        for item in order.items:
            item.status = "Cancelled"
        db.commit()

        AuditService.log_action(
            db=db,
            action="CANCEL_ORDER",
            entity_type="Order",
            entity_id=order_id,
            user_id=current_user.id,
            old_value=old_status,
            new_value=f"Cancelled ({reason})"
        )

        res = OrderService.format_order_response(order)
        KitchenService._broadcast_event(order.restaurant_id, "order.cancelled", res["order"])
        return res

    @staticmethod
    def cancel_item(db: Session, order_id: str, item_id: str, reason: str, current_user: User) -> Dict[str, Any]:
        order = OrderRepository.get_order_by_id(db, order_id)
        if not order:
            raise HTTPException(status_code=404, detail="Order not found.")

        item = OrderRepository.update_item(db, item_id, status="Cancelled")
        if not item:
            raise HTTPException(status_code=404, detail="Order item not found.")

        OrderRepository.recalculate_totals(db, order_id)

        AuditService.log_action(
            db=db,
            action="CANCEL_ITEM",
            entity_type="OrderItem",
            entity_id=item_id,
            user_id=current_user.id,
            new_value=f"Cancelled ({reason})"
        )

        res = OrderService.format_order_response(order)
        KitchenService._broadcast_event(order.restaurant_id, "order.updated", res["order"])
        return res

    @staticmethod
    def update_priority(db: Session, order_id: str, priority: str, current_user: User) -> Dict[str, Any]:
        order = OrderRepository.get_order_by_id(db, order_id)
        if not order:
            raise HTTPException(status_code=404, detail="Order not found.")

        old_priority = order.priority
        order.priority = priority
        db.commit()

        AuditService.log_action(
            db=db,
            action="UPDATE_PRIORITY",
            entity_type="Order",
            entity_id=order_id,
            user_id=current_user.id,
            old_value=old_priority,
            new_value=priority
        )

        res = OrderService.format_order_response(order)
        KitchenService._broadcast_event(order.restaurant_id, "order.updated", res["order"])
        return res

    @staticmethod
    def get_active_kitchen_orders(
        db: Session,
        restaurant_id: str,
        station_id: Optional[str] = None,
        priority_filter: Optional[str] = None,
        sort_by: str = "oldest"
    ) -> List[Dict[str, Any]]:
        active_statuses = ["Order Confirmed", "Accepted", "Preparing", "Ready"]
        orders = KitchenRepository.get_kitchen_orders(
            db=db,
            restaurant_id=restaurant_id,
            statuses=active_statuses,
            station_id=station_id,
            priority_filter=priority_filter,
            sort_by=sort_by
        )
        return [OrderService.format_order_response(o)["order"] for o in orders]
