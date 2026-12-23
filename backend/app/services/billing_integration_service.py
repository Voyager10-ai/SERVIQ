from typing import Dict, Any, List
from fastapi import HTTPException, status
from sqlalchemy.orm import Session

from app.models.table_session import TableSession
from app.models.order import Order, OrderItem


class BillingIntegrationService:
    @staticmethod
    def get_billing_session_contract(db: Session, session_id: str) -> Dict[str, Any]:
        """
        Phase 6 Billing Integration Contract:
        GET /api/billing/session/{session_id}
        """
        session = db.query(TableSession).filter(TableSession.id == session_id).first()
        if not session:
            raise HTTPException(
                status_code=status.HTTP_404_NOT_FOUND,
                detail=f"Table session '{session_id}' not found."
            )

        orders_data: List[Dict[str, Any]] = []
        for ord in session.orders:
            if ord.status == "Cancelled":
                continue

            items_data = [
                {
                    "item_id": item.id,
                    "dish_id": item.dish_id,
                    "dish_name": item.dish_name_snapshot or (item.dish.name if item.dish else "Unknown Dish"),
                    "quantity": item.quantity,
                    "unit_price": item.unit_price_snapshot or item.unit_price,
                    "subtotal": item.subtotal,
                    "special_instructions": item.special_instructions,
                    "status": item.status,
                }
                for item in ord.items
            ]

            orders_data.append({
                "order_id": ord.id,
                "order_number": ord.order_number,
                "status": ord.status,
                "subtotal": ord.total_amount - ord.tax_amount,
                "tax_amount": ord.tax_amount,
                "total_amount": ord.total_amount,
                "created_at": ord.created_at.isoformat() if ord.created_at else None,
                "items": items_data,
            })

        return {
            "status": "success",
            "session_id": session.id,
            "restaurant_id": session.restaurant_id,
            "branch_id": getattr(session, "branch_id", "main_branch"),
            "table_id": session.table_id,
            "table_number": session.table.table_number if session.table else "N/A",
            "guest_count": session.guest_count,
            "waiter_id": session.waiter_id,
            "waiter_name": session.waiter.full_name if session.waiter else "Unassigned",
            "status": session.status,
            "started_at": session.started_at.isoformat() if session.started_at else None,
            "bill_requested_at": session.bill_requested_at.isoformat() if session.bill_requested_at else None,
            "orders": orders_data,
        }
