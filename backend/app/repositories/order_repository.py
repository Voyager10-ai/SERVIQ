from typing import List, Optional, Tuple
from datetime import datetime, timezone
from sqlalchemy.orm import Session
from sqlalchemy import desc, func
from app.models.order import Order, OrderItem, OrderTimeline
from app.models.table import Table


class OrderRepository:

    @staticmethod
    def get_orders_by_restaurant(
        db: Session,
        restaurant_id: str,
        status_filter: Optional[str] = None,
        table_id: Optional[str] = None,
        waiter_id: Optional[str] = None,
        skip: int = 0,
        limit: int = 50
    ) -> List[Order]:
        query = db.query(Order).filter(Order.restaurant_id == restaurant_id)

        if status_filter:
            query = query.filter(Order.status == status_filter)

        if table_id:
            query = query.filter(Order.table_id == table_id)

        if waiter_id:
            query = query.filter(Order.waiter_id == waiter_id)

        return query.order_by(desc(Order.updated_at)).offset(skip).limit(limit).all()

    @staticmethod
    def get_order_by_id(db: Session, order_id: str) -> Optional[Order]:
        return db.query(Order).filter(Order.id == order_id).first()

    @staticmethod
    def get_order_by_idempotency_key(db: Session, key: str) -> Optional[Order]:
        if not key:
            return None
        return db.query(Order).filter(Order.idempotency_key == key).first()

    @staticmethod
    def get_active_order_for_table(db: Session, table_id: str) -> Optional[Order]:
        return db.query(Order).filter(
            Order.table_id == table_id,
            Order.status.notin_(["Completed", "Cancelled"])
        ).order_by(desc(Order.created_at)).first()

    @staticmethod
    def generate_order_number(db: Session, restaurant_id: str) -> int:
        max_num = db.query(func.max(Order.order_number)).filter(
            Order.restaurant_id == restaurant_id
        ).scalar()
        if max_num:
            return max_num + 1
        return 1001

    @staticmethod
    def create_order(
        db: Session,
        restaurant_id: str,
        table_id: str,
        waiter_id: Optional[str] = None,
        notes: Optional[str] = None,
        guest_count: Optional[int] = None,
        priority: str = "normal",
        idempotency_key: Optional[str] = None
    ) -> Order:
        if idempotency_key:
            existing = OrderRepository.get_order_by_idempotency_key(db, idempotency_key)
            if existing:
                return existing

        order_num = OrderRepository.generate_order_number(db, restaurant_id)

        order = Order(
            restaurant_id=restaurant_id,
            table_id=table_id,
            waiter_id=waiter_id,
            order_number=order_num,
            guest_count=guest_count,
            priority=priority,
            status="Waiting for Order",
            notes=notes,
            idempotency_key=idempotency_key
        )
        db.add(order)
        db.commit()
        db.refresh(order)

        # Add initial timeline event
        timeline = OrderTimeline(
            order_id=order.id,
            status="Customer Seated",
            event_note="Table seated & order initiated."
        )
        db.add(timeline)
        db.commit()
        return order

    @staticmethod
    def add_or_merge_item(
        db: Session,
        order_id: str,
        dish_id: str,
        quantity: int,
        unit_price: float,
        special_instructions: Optional[str] = None,
        station_id: Optional[str] = None
    ) -> OrderItem:
        existing_item = db.query(OrderItem).filter(
            OrderItem.order_id == order_id,
            OrderItem.dish_id == dish_id,
            OrderItem.special_instructions == special_instructions
        ).first()

        from app.models.dish import Dish
        dish = db.query(Dish).filter(Dish.id == dish_id).first()
        dish_name = dish.name if dish else "Dish Item"

        if existing_item:
            existing_item.quantity += quantity
            existing_item.subtotal = existing_item.quantity * unit_price
            if not existing_item.dish_name_snapshot:
                existing_item.dish_name_snapshot = dish_name
            if not existing_item.unit_price_snapshot:
                existing_item.unit_price_snapshot = unit_price
            if station_id:
                existing_item.station_id = station_id
            db.commit()
            db.refresh(existing_item)
            return existing_item

        new_item = OrderItem(
            order_id=order_id,
            dish_id=dish_id,
            quantity=quantity,
            unit_price=unit_price,
            subtotal=quantity * unit_price,
            dish_name_snapshot=dish_name,
            unit_price_snapshot=unit_price,
            special_instructions=special_instructions,
            status="Pending",
            station_id=station_id
        )
        db.add(new_item)
        db.commit()
        db.refresh(new_item)
        return new_item

    @staticmethod
    def update_item(
        db: Session,
        item_id: str,
        quantity: Optional[int] = None,
        special_instructions: Optional[str] = None,
        status: Optional[str] = None,
        station_id: Optional[str] = None
    ) -> Optional[OrderItem]:
        item = db.query(OrderItem).filter(OrderItem.id == item_id).first()
        if not item:
            return None

        if quantity is not None and quantity > 0:
            item.quantity = quantity
            item.subtotal = item.quantity * item.unit_price

        if special_instructions is not None:
            item.special_instructions = special_instructions

        if status is not None:
            item.status = status

        if station_id is not None:
            item.station_id = station_id

        db.commit()
        db.refresh(item)
        return item

    @staticmethod
    def delete_item(db: Session, item_id: str) -> bool:
        item = db.query(OrderItem).filter(OrderItem.id == item_id).first()
        if not item:
            return False
        db.delete(item)
        db.commit()
        return True

    @staticmethod
    def recalculate_totals(db: Session, order_id: str) -> Order:
        order = db.query(Order).filter(Order.id == order_id).first()
        if not order:
            return None

        subtotal_sum = sum(item.subtotal for item in order.items if item.status != "Cancelled")
        tax = round(subtotal_sum * 0.05, 2)  # 5% tax rate
        order.tax_amount = tax
        order.total_amount = round(subtotal_sum + tax, 2)

        db.commit()
        db.refresh(order)
        return order

    @staticmethod
    def update_status(
        db: Session,
        order_id: str,
        status: str,
        event_note: Optional[str] = None
    ) -> Optional[Order]:
        order = db.query(Order).filter(Order.id == order_id).first()
        if not order:
            return None

        now = datetime.now(timezone.utc)
        order.status = status

        if status == "Order Confirmed" and not order.confirmed_at:
            order.confirmed_at = now
        elif status == "Accepted" and not order.accepted_at:
            order.accepted_at = now
        elif status == "Preparing" and not order.preparation_started_at:
            order.preparation_started_at = now
        elif status == "Ready" and not order.ready_at:
            order.ready_at = now
        elif status == "Serving" and not order.served_at:
            order.served_at = now
        elif status == "Completed" and not order.completed_at:
            order.completed_at = now
        elif status == "Cancelled" and not order.cancelled_at:
            order.cancelled_at = now

        db.commit()

        # Update associated Table status
        table = db.query(Table).filter(Table.id == order.table_id).first()
        if table:
            if status == "Completed" or status == "Cancelled":
                table.status = "Cleaning Required"
            else:
                table.status = status
            db.commit()

        # Add Timeline log
        timeline = OrderTimeline(
            order_id=order.id,
            status=status,
            event_note=event_note or f"Order status changed to {status}."
        )
        db.add(timeline)
        db.commit()

        db.refresh(order)
        return order
