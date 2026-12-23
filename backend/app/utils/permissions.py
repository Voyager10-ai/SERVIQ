from typing import Dict, List
from fastapi import HTTPException, status
from app.models.user import User


class StaffPermissions:
    PERMISSION_MATRIX: Dict[str, List[str]] = {
        "OWNER": [
            "view_tables", "create_order", "modify_order", "accept_kitchen_order",
            "mark_preparing", "mark_ready", "request_bill", "cancel_bill_request",
            "manage_cleaning", "transfer_table", "staff_management", "manager_override",
            "system_health"
        ],
        "MANAGER": [
            "view_tables", "create_order", "modify_order", "accept_kitchen_order",
            "mark_preparing", "mark_ready", "request_bill", "cancel_bill_request",
            "manage_cleaning", "transfer_table", "staff_management", "manager_override",
            "system_health"
        ],
        "WAITER": [
            "view_tables", "create_order", "modify_order", "request_bill", "cancel_bill_request"
        ],
        "KITCHEN": [
            "view_tables", "accept_kitchen_order", "mark_preparing", "mark_ready"
        ],
        "CLEANING": [
            "view_tables", "manage_cleaning"
        ]
    }

    @classmethod
    def check_permission(cls, user: User, action: str) -> bool:
        user_role = (user.role or "WAITER").upper()
        # Default fallback for admin / manager roles
        if user_role in ["OWNER", "MANAGER", "ADMIN"]:
            return True

        allowed_actions = cls.PERMISSION_MATRIX.get(user_role, [])
        if action not in allowed_actions:
            raise HTTPException(
                status_code=status.HTTP_403_FORBIDDEN,
                detail=f"User role '{user_role}' does not have permission to execute action '{action}'."
            )
        return True


def check_user_role(user: User, allowed_roles: List[str]) -> bool:
    user_role = (user.role or "").lower()
    allowed = [r.lower() for r in allowed_roles]
    return user_role in allowed or user_role in ["admin", "owner", "manager"]
