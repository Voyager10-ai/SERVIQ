from typing import Dict, Any, Optional, List
from sqlalchemy.orm import Session
from fastapi import HTTPException, status
from datetime import datetime, timezone

from app.repositories.order_repository import OrderRepository
from app.repositories.dish_repository import DishRepository
from app.repositories.table_session_repository import TableSessionRepository
from app.services.notification_service import NotificationService
from app.models.table import Table
from app.models.order import OrderItem


class OrderService:

    @staticmethod
    def get_or_create_active_order(
        db: Session,
        restaurant_id: str,
        table_id: str,
        waiter_id: Optional[str] = None,
        notes: Optional[str] = None
    ) -> Dict[str, Any]:
        table = db.query(Table).filter(Table.id == table_id).first()
        if not table:
            raise HTTPException(status_code=404, detail="Table not found.")

        # Ensure Table Session exists
        session = TableSessionRepository.get_or_create_active_session(
            db=db,
            restaurant_id=restaurant_id,
            table_id=table_id,
            guest_count=table.capacity or 2,
            waiter_id=waiter_id
        )

        order = OrderRepository.get_active_order_for_table(db, table_id)
        if not order:
            order = OrderRepository.create_order(
                db=db,
                restaurant_id=restaurant_id,
                table_id=table_id,
                waiter_id=waiter_id,
                notes=notes
            )
            order.session_id = session.id
            table.status = "Waiting for Order"
            db.commit()
            db.refresh(order)
        elif not order.session_id:
            order.session_id = session.id
            db.commit()

        return OrderService.format_order_response(order)

    @staticmethod
    def add_item_to_order(
        db: Session,
        order_id: str,
        dish_id: str,
        quantity: int = 1,
        special_instructions: Optional[str] = None,
        is_manager: bool = False
    ) -> Dict[str, Any]:
        order = OrderRepository.get_order_by_id(db, order_id)
        if not order:
            raise HTTPException(status_code=404, detail="Order not found.")

        if order.status in ["Completed", "Cancelled"]:
            raise HTTPException(status_code=400, detail="Cannot modify a closed order.")

        # Allow adding new items to active orders
        if order.status in ["Completed", "Cancelled"]:
            raise HTTPException(status_code=400, detail="Cannot modify a closed order.")

        dish = DishRepository.get_by_id(db, dish_id)
        if not dish or dish.availability != "Available":
            raise HTTPException(
                status_code=400,
                detail=f"Dish '{dish.name if dish else 'Dish'}' is currently unavailable."
            )

        if quantity <= 0:
            raise HTTPException(status_code=400, detail="Quantity must be greater than zero.")

        OrderRepository.add_or_merge_item(
            db=db,
            order_id=order_id,
            dish_id=dish_id,
            quantity=quantity,
            unit_price=dish.price,
            special_instructions=special_instructions
        )

        updated_order = OrderRepository.recalculate_totals(db, order_id)
        return OrderService.format_order_response(updated_order)

    @staticmethod
    def update_order_item(
        db: Session,
        order_id: str,
        item_id: str,
        quantity: Optional[int] = None,
        special_instructions: Optional[str] = None,
        is_manager: bool = False
    ) -> Dict[str, Any]:
        order = OrderRepository.get_order_by_id(db, order_id)
        if not order:
            raise HTTPException(status_code=404, detail="Order not found.")

        if order.status in ["Completed", "Cancelled"]:
            raise HTTPException(status_code=400, detail="Cannot modify a closed order.")

        if order.status in ["Preparing", "Ready", "Served"] and not is_manager:
            raise HTTPException(
                status_code=400,
                detail="Order cannot be modified. Kitchen has already started preparing this order."
            )

        if quantity is not None and quantity <= 0:
            OrderRepository.delete_item(db, item_id)
        else:
            OrderRepository.update_item(
                db=db,
                item_id=item_id,
                quantity=quantity,
                special_instructions=special_instructions
            )

        updated_order = OrderRepository.recalculate_totals(db, order_id)
        return OrderService.format_order_response(updated_order)

    @staticmethod
    def remove_order_item(
        db: Session,
        order_id: str,
        item_id: str,
        is_manager: bool = False
    ) -> Dict[str, Any]:
        order = OrderRepository.get_order_by_id(db, order_id)
        if not order:
            raise HTTPException(status_code=404, detail="Order not found.")

        if order.status in ["Preparing", "Ready", "Served"] and not is_manager:
            raise HTTPException(
                status_code=400,
                detail="Order cannot be modified. Kitchen has already started preparing this order."
            )

        OrderRepository.delete_item(db, item_id)
        updated_order = OrderRepository.recalculate_totals(db, order_id)
        return OrderService.format_order_response(updated_order)

    @staticmethod
    def serve_item(db: Session, order_id: str, item_id: str) -> Dict[str, Any]:
        order = OrderRepository.get_order_by_id(db, order_id)
        if not order:
            raise HTTPException(status_code=404, detail="Order not found.")

        item = db.query(OrderItem).filter(OrderItem.id == item_id, OrderItem.order_id == order_id).first()
        if not item:
            raise HTTPException(status_code=404, detail="Order item not found.")

        item.status = "Served"
        db.commit()

        # Check if all active items are served
        active_items = [i for i in order.items if i.status != "Cancelled"]
        all_served = all(i.status == "Served" for i in active_items) if active_items else False

        if all_served and order.status != "Served":
            OrderRepository.update_status(db, order_id, "Served", "All items served to table.")

        return OrderService.format_order_response(order)

    @staticmethod
    def update_status(
        db: Session,
        order_id: str,
        status: str,
        event_note: Optional[str] = None
    ) -> Dict[str, Any]:
        valid_statuses = [
            "Waiting for Order",
            "Order Confirmed",
            "Accepted",
            "Preparing",
            "Ready",
            "Serving",
            "Served",
            "Dining",
            "Bill Requested",
            "Completed",
            "Cancelled"
        ]
        if status not in valid_statuses:
            raise HTTPException(status_code=400, detail=f"Invalid status '{status}'.")

        current_order = OrderRepository.get_order_by_id(db, order_id)
        if current_order:
            from app.services.state_machine_service import StateMachineService
            StateMachineService.validate_order_transition(current_order.status, status)

        updated_order = OrderRepository.update_status(
            db=db,
            order_id=order_id,
            status=status,
            event_note=event_note
        )
        if not updated_order:
            raise HTTPException(status_code=404, detail="Order not found.")

        # Notification dispatches
        table_num = updated_order.table.table_number if updated_order.table else "N/A"
        ord_num = getattr(updated_order, "order_number", 1000)

        if status == "Ready":
            NotificationService.notify(
                db=db,
                restaurant_id=updated_order.restaurant_id,
                type="ORDER_READY",
                title=f"Order #{ord_num} is Ready",
                message=f"Order #{ord_num} is ready for Table {table_num}.",
                role_target="waiter",
                user_id=updated_order.waiter_id,
                order_id=updated_order.id,
                table_id=updated_order.table_id
            )
        elif status == "Cancelled":
            NotificationService.notify(
                db=db,
                restaurant_id=updated_order.restaurant_id,
                type="ORDER_CANCELLED",
                title=f"Order #{ord_num} Cancelled",
                message=f"Order #{ord_num} for Table {table_num} was cancelled.",
                role_target="all",
                order_id=updated_order.id,
                table_id=updated_order.table_id
            )
        elif status == "Bill Requested":
            NotificationService.notify(
                db=db,
                restaurant_id=updated_order.restaurant_id,
                type="BILL_REQUESTED",
                title=f"Bill Requested — Table {table_num}",
                message=f"Table {table_num} requested the final bill.",
                role_target="waiter",
                user_id=updated_order.waiter_id,
                order_id=updated_order.id,
                table_id=updated_order.table_id
            )

        return OrderService.format_order_response(updated_order)

    @staticmethod
    def format_order_response(order) -> Dict[str, Any]:
        table_num = order.table.table_number if order.table else "N/A"
        floor_name = order.table.floor.name if (order.table and order.table.floor) else "Main Area"
        waiter_name = order.waiter.full_name if order.waiter else "Unassigned"
        guest_count = getattr(order, "guest_count", None) or (order.table.capacity if order.table else 2)

        formatted_items = []
        for item in order.items:
            station_name = item.station.name if getattr(item, "station", None) else None
            formatted_items.append({
                "id": item.id,
                "dish_id": item.dish_id,
                "dish_name": item.dish.name if item.dish else "Unknown Dish",
                "dish_type": item.dish.dish_type if item.dish else "Veg",
                "dish_image": item.dish.image if item.dish else None,
                "quantity": item.quantity,
                "unit_price": item.unit_price,
                "subtotal": item.subtotal,
                "special_instructions": item.special_instructions,
                "status": getattr(item, "status", "Pending") or "Pending",
                "station_id": getattr(item, "station_id", None),
                "station_name": station_name
            })

        formatted_timeline = []
        for tl in order.timeline:
            formatted_timeline.append({
                "id": tl.id,
                "status": tl.status,
                "event_note": tl.event_note,
                "timestamp": tl.created_at.isoformat() if tl.created_at else None
            })

        return {
            "status": "success",
            "order": {
                "id": order.id,
                "restaurant_id": order.restaurant_id,
                "table_id": order.table_id,
                "session_id": getattr(order, "session_id", None),
                "table_number": table_num,
                "floor_name": floor_name,
                "waiter_id": order.waiter_id,
                "waiter_name": waiter_name,
                "order_number": getattr(order, "order_number", 1000) or 1000,
                "guest_count": guest_count,
                "priority": getattr(order, "priority", "normal") or "normal",
                "status": order.status,
                "subtotal": round(order.total_amount - order.tax_amount, 2),
                "tax_amount": order.tax_amount,
                "total_amount": order.total_amount,
                "notes": order.notes,
                "confirmed_at": order.confirmed_at.isoformat() if getattr(order, "confirmed_at", None) else None,
                "accepted_at": order.accepted_at.isoformat() if getattr(order, "accepted_at", None) else None,
                "preparation_started_at": order.preparation_started_at.isoformat() if getattr(order, "preparation_started_at", None) else None,
                "ready_at": order.ready_at.isoformat() if getattr(order, "ready_at", None) else None,
                "served_at": order.served_at.isoformat() if getattr(order, "served_at", None) else None,
                "completed_at": order.completed_at.isoformat() if getattr(order, "completed_at", None) else None,
                "cancelled_at": order.cancelled_at.isoformat() if getattr(order, "cancelled_at", None) else None,
                "cancellation_reason": getattr(order, "cancellation_reason", None),
                "created_at": order.created_at.isoformat() if order.created_at else None,
                "updated_at": order.updated_at.isoformat() if order.updated_at else None,
                "items": formatted_items,
                "timeline": formatted_timeline
            }
        }

    @staticmethod
    def send_whatsapp_bill(db: Session, order_id: str, phone: str) -> Dict[str, Any]:
        import urllib.parse
        from app.models.order import OrderTimeline

        order = OrderRepository.get_order_by_id(db, order_id)
        if not order:
            raise HTTPException(status_code=404, detail="Order not found.")

        table_num = order.table.table_number if order.table else "N/A"
        restaurant_name = order.restaurant.restaurant_name if order.restaurant else "ServIQ Fine Dining"
        currency = "₹"

        items_text = []
        for i in order.items:
            dish_name = i.dish.name if i.dish else "Item"
            items_text.append(f"• {i.quantity}x {dish_name} — ₹{i.subtotal:.2f}")

        bill_no = f"INV-{order.id[:6].upper()}"
        subtotal = round(order.total_amount - order.tax_amount, 2)

        message_body = (
            f"🧾 *{restaurant_name} — Official Digital Receipt*\n"
            f"Invoice #: {bill_no}\n"
            f"Table: Table {table_num} | Guests: {order.table.capacity if order.table else 2}\n\n"
            f"*Order Summary:*\n"
            + "\n".join(items_text) + "\n\n"
            f"*Subtotal:* ₹{subtotal:.2f}\n"
            f"*Taxes (5% GST):* ₹{order.tax_amount:.2f}\n"
            f"*Grand Total:* ₹{order.total_amount:.2f}\n\n"
            f"Thank you for dining with us! Please visit again.\n"
            f"_Powered by ServIQ Operating System_"
        )

        clean_phone = "".join(c for c in phone if c.isdigit())
        if len(clean_phone) == 10:
            clean_phone = "91" + clean_phone

        encoded_text = urllib.parse.quote(message_body)
        whatsapp_url = f"https://wa.me/{clean_phone}?text={encoded_text}"

        timeline = OrderTimeline(
            order_id=order.id,
            status="WhatsApp Bill Dispatched",
            event_note=f"Digital Bill dispatched to WhatsApp (+{clean_phone})."
        )
        db.add(timeline)

        # Automatically update table to Available & complete dining session
        if order.table:
            order.table.status = "Available"
            order.table.waiter_id = None

        if hasattr(order, "session") and order.session:
            order.session.status = "CLOSED"

        order.status = "Completed"
        db.commit()

        return {
            "status": "success",
            "message": f"WhatsApp bill link generated for +{clean_phone}. Table is now Available.",
            "whatsapp_url": whatsapp_url,
            "message_text": message_body
        }

    @staticmethod
    def auto_dispatch_pdf_and_whatsapp(db: Session, order_id: str, phone: str) -> Dict[str, Any]:
        from app.services.pdf_service import PDFService
        from app.services.whatsapp_service import WhatsAppService
        from app.models.order import OrderTimeline

        order = OrderRepository.get_order_by_id(db, order_id)
        if not order:
            raise HTTPException(status_code=404, detail="Order not found.")

        # 1. Generate Official PDF Bill Document
        pdf_rel_path = PDFService.generate_bill_pdf(order)

        # 2. Automated WhatsApp Cloud Dispatch Service
        dispatch_result = WhatsAppService.send_automated_bill(phone, pdf_rel_path, order)

        # 3. Log Timeline Event
        clean_phone = "".join(c for c in phone if c.isdigit())
        timeline = OrderTimeline(
            order_id=order.id,
            status="⚡ 1-Click PDF & WhatsApp Dispatched",
            event_note=f"Official PDF bill generated ({pdf_rel_path}) & WhatsApp dispatched to +{clean_phone}."
        )
        db.add(timeline)

        # Automatically update table to Available & complete dining session
        if order.table:
            order.table.status = "Available"
            order.table.waiter_id = None

        if hasattr(order, "session") and order.session:
            order.session.status = "CLOSED"

        order.status = "Completed"
        db.commit()

        return {
            "status": "success",
            "message": f"⚡ PDF Bill generated & WhatsApp bill dispatched directly to +{clean_phone}! Table is now Available.",
            "pdf_url": pdf_rel_path,
            "whatsapp_url": dispatch_result.get("whatsapp_url", ""),
            "dispatch_info": dispatch_result
        }


