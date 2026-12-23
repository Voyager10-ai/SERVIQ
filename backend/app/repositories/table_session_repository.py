from typing import Optional, List, Tuple, Dict, Any
from datetime import datetime, timezone
from sqlalchemy.orm import Session
from sqlalchemy import desc, or_

from app.models.table_session import TableSession
from app.models.order import Order, OrderItem
from app.models.table import Table


class TableSessionRepository:
    @staticmethod
    def get_or_create_active_session(
        db: Session,
        restaurant_id: str,
        table_id: str,
        guest_count: int = 2,
        waiter_id: Optional[str] = None
    ) -> TableSession:
        session = (
            db.query(TableSession)
            .filter(
                TableSession.table_id == table_id,
                TableSession.status.in_(["OPEN", "DINING", "BILL_REQUESTED", "BILLING_IN_PROGRESS"])
            )
            .order_by(desc(TableSession.created_at))
            .first()
        )
        if session:
            if waiter_id and not session.waiter_id:
                session.waiter_id = waiter_id
            if guest_count > session.guest_count:
                session.guest_count = guest_count
            db.commit()
            db.refresh(session)
            return session

        # Generate next session number for restaurant
        last_session = (
            db.query(TableSession)
            .filter(TableSession.restaurant_id == restaurant_id)
            .order_by(desc(TableSession.session_number))
            .first()
        )
        next_number = (last_session.session_number + 1) if last_session and last_session.session_number else 4500

        new_session = TableSession(
            restaurant_id=restaurant_id,
            table_id=table_id,
            session_number=next_number,
            status="OPEN",
            guest_count=guest_count,
            waiter_id=waiter_id,
        )
        db.add(new_session)
        db.commit()
        db.refresh(new_session)
        return new_session

    @staticmethod
    def get_active_session_by_table(db: Session, table_id: str) -> Optional[TableSession]:
        return (
            db.query(TableSession)
            .filter(
                TableSession.table_id == table_id,
                TableSession.status.in_(["OPEN", "DINING", "BILL_REQUESTED", "BILLING_IN_PROGRESS"])
            )
            .order_by(desc(TableSession.created_at))
            .first()
        )

    @staticmethod
    def get_session_by_id(db: Session, session_id: str) -> Optional[TableSession]:
        return db.query(TableSession).filter(TableSession.id == session_id).first()

    @staticmethod
    def validate_session_for_billing(db: Session, session_id: str) -> Tuple[bool, Optional[str], List[Dict[str, Any]]]:
        session = db.query(TableSession).filter(TableSession.id == session_id).first()
        if not session:
            return False, "Table session not found.", []

        # Find orders belonging to session that are unresolved
        unresolved_orders = []
        for order in session.orders:
            if order.status in ["Waiting for Order", "Order Confirmed", "Accepted", "Preparing"]:
                ord_num = getattr(order, "order_number", 1000)
                unresolved_orders.append({
                    "order_id": order.id,
                    "order_number": ord_num,
                    "status": order.status,
                    "reason": f"Order #{ord_num} is still in state '{order.status}'."
                })
            else:
                # Check for individual item statuses
                preparing_items = [i for i in order.items if i.status in ["Pending", "Preparing"]]
                if preparing_items:
                    ord_num = getattr(order, "order_number", 1000)
                    item_names = ", ".join([i.dish.name if i.dish else "Item" for i in preparing_items])
                    unresolved_orders.append({
                        "order_id": order.id,
                        "order_number": ord_num,
                        "status": order.status,
                        "reason": f"Order #{ord_num} has items preparing ({item_names})."
                    })

        if unresolved_orders:
            primary_reason = unresolved_orders[0]["reason"]
            return False, f"Cannot request bill yet. {primary_reason}", unresolved_orders

        return True, None, []

    @staticmethod
    def request_bill(db: Session, session_id: str) -> Optional[TableSession]:
        session = db.query(TableSession).filter(TableSession.id == session_id).first()
        if not session:
            return None

        session.status = "BILL_REQUESTED"
        session.bill_requested_at = datetime.now(timezone.utc)

        # Update table status to standard Title Case 'Bill Requested'
        table = db.query(Table).filter(Table.id == session.table_id).first()
        if table:
            table.status = "Bill Requested"

        # Also update all active non-cancelled orders for this session to 'Bill Requested'
        for order in session.orders:
            if order.status not in ["Completed", "Cancelled"]:
                order.status = "Bill Requested"

        db.commit()
        db.refresh(session)

        # Broadcast real-time WebSocket update for automatic UI refresh
        try:
            from app.services.websocket_service import ws_manager
            ws_manager.broadcast_sync({
                "event": "table.updated",
                "table_id": session.table_id,
                "status": "Bill Requested",
                "session_id": session.id
            })
        except Exception as e:
            print("WS broadcast error in request_bill:", e)

        return session

    @staticmethod
    def cancel_bill_request(db: Session, session_id: str) -> Optional[TableSession]:
        session = db.query(TableSession).filter(TableSession.id == session_id).first()
        if not session:
            return None

        session.status = "DINING"
        table = db.query(Table).filter(Table.id == session.table_id).first()
        if table:
            table.status = "Occupied"

        db.commit()
        db.refresh(session)
        return session

    @staticmethod
    def start_billing(db: Session, session_id: str) -> Optional[TableSession]:
        session = db.query(TableSession).filter(TableSession.id == session_id).first()
        if not session:
            return None

        session.status = "BILLING_IN_PROGRESS"
        session.billing_started_at = datetime.now(timezone.utc)
        db.commit()
        db.refresh(session)
        return session

    @staticmethod
    def close_session(db: Session, session_id: str, reason: Optional[str] = None) -> Optional[TableSession]:
        session = db.query(TableSession).filter(TableSession.id == session_id).first()
        if not session:
            return None

        session.status = "CLOSED"
        session.closed_at = datetime.now(timezone.utc)
        if reason:
            session.closed_reason = reason

        # Mark all active orders for session as Completed
        for order in session.orders:
            if order.status not in ["Completed", "Cancelled"]:
                order.status = "Completed"
                order.completed_at = datetime.now(timezone.utc)

        # Transition table status to "Cleaning Required"
        table = db.query(Table).filter(Table.id == session.table_id).first()
        if table:
            table.status = "Cleaning Required"

        db.commit()
        db.refresh(session)
        return session

    @staticmethod
    def get_bill_requests(db: Session, restaurant_id: str) -> List[TableSession]:
        return (
            db.query(TableSession)
            .filter(
                TableSession.restaurant_id == restaurant_id,
                TableSession.status.in_(["BILL_REQUESTED", "BILLING_IN_PROGRESS"])
            )
            .order_by(desc(TableSession.bill_requested_at))
            .all()
        )
