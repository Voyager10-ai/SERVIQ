from typing import Dict, Any, Optional, List
from fastapi import HTTPException, status
from sqlalchemy.orm import Session

from app.models.order import Order
from app.models.table import Table
from app.models.table_session import TableSession


class StateMachineService:
    # Valid Order State Machine Transitions
    ORDER_TRANSITIONS: Dict[str, List[str]] = {
        "DRAFT": ["Order Confirmed", "Cancelled"],
        "Waiting for Order": ["Order Confirmed", "Cancelled"],
        "Order Confirmed": ["Accepted", "Preparing", "Cancelled"],
        "Accepted": ["Preparing", "Cancelled"],
        "Preparing": ["Ready", "Cancelled"],
        "Ready": ["Served", "Completed", "Cancelled"],
        "Served": ["Completed", "Bill Requested", "Order Confirmed", "Preparing", "Cancelled"],
        "Bill Requested": ["Completed", "Order Confirmed", "Preparing", "Dining", "Cancelled"],
        "Dining": ["Completed", "Bill Requested", "Order Confirmed", "Preparing", "Cancelled"],
        "Completed": [],
        "Cancelled": [],
    }

    # Valid Table State Machine Transitions
    TABLE_TRANSITIONS: Dict[str, List[str]] = {
        "Available": ["Occupied", "Waiting for Order"],
        "Occupied": ["Waiting for Order", "Order Confirmed", "Dining", "Bill Requested", "Cleaning Required", "Available"],
        "Waiting for Order": ["Order Confirmed", "Occupied", "Available"],
        "Order Confirmed": ["Preparing", "Dining", "Available"],
        "Preparing": ["Ready", "Dining", "Available"],
        "Ready": ["Served", "Dining", "Bill Requested", "Available"],
        "Dining": ["Bill Requested", "Billing In Progress", "Cleaning Required", "Available"],
        "Bill Requested": ["Billing In Progress", "Cleaning Required", "Available", "Completed"],
        "Billing In Progress": ["Cleaning Required", "Available", "Completed"],
        "Cleaning Required": ["Cleaning", "Available"],
        "Cleaning": ["Available"],
    }

    @classmethod
    def validate_order_transition(
        cls, current_status: str, target_status: str, is_manager_override: bool = False, reason: Optional[str] = None
    ) -> bool:
        """
        Validates if an order can transition from current_status to target_status.
        """
        if current_status == target_status:
            return True

        allowed = cls.ORDER_TRANSITIONS.get(current_status, [])
        if target_status not in allowed:
            raise HTTPException(
                status_code=status.HTTP_400_BAD_REQUEST,
                detail={
                    "error_code": "ORDER_INVALID_TRANSITION",
                    "message": f"Order cannot transition from '{current_status}' to '{target_status}'. Allowed target states: {allowed}",
                },
            )

        # Manager Authorization Check for cancelling orders in PREPARING state
        if target_status == "Cancelled" and current_status == "Preparing":
            if not is_manager_override:
                raise HTTPException(
                    status_code=status.HTTP_403_FORBIDDEN,
                    detail={
                        "error_code": "MANAGER_OVERRIDE_REQUIRED",
                        "message": "Cancelling an order in PREPARING state requires Manager authorization.",
                    },
                )
            if not reason:
                raise HTTPException(
                    status_code=status.HTTP_400_BAD_REQUEST,
                    detail={
                        "error_code": "REASON_REQUIRED",
                        "message": "Cancellation reason is mandatory for Manager order cancellation.",
                    },
                )

        return True

    @classmethod
    def validate_table_transition(cls, current_status: str, target_status: str) -> bool:
        """
        Validates if a table can transition from current_status to target_status.
        """
        if current_status == target_status:
            return True

        allowed = cls.TABLE_TRANSITIONS.get(current_status, [])
        if target_status not in allowed:
            raise HTTPException(
                status_code=status.HTTP_400_BAD_REQUEST,
                detail={
                    "error_code": "TABLE_INVALID_TRANSITION",
                    "message": f"Table cannot transition from '{current_status}' to '{target_status}'. Allowed target states: {allowed}",
                },
            )

        return True
