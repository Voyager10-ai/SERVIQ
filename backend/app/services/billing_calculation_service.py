import uuid
from typing import Optional, List, Dict, Any, Tuple
from datetime import datetime, timezone
from sqlalchemy.orm import Session
from sqlalchemy import desc

from app.models.table_session import TableSession
from app.models.order import Order, OrderItem
from app.models.bill import Bill
from app.models.bill_item import BillItem
from app.models.restaurant import Restaurant
from app.models.audit_log import AuditLog
from app.services.tax_calculation_service import TaxCalculationService
from app.services.notification_service import NotificationService


class BillingCalculationService:

    @staticmethod
    def generate_bill_number(db: Session, restaurant_id: str) -> str:
        """Generate unique sequential bill number per restaurant (e.g., INV-2026-000124)."""
        current_year = datetime.now(timezone.utc).year
        last_bill = (
            db.query(Bill)
            .filter(Bill.restaurant_id == restaurant_id)
            .order_by(desc(Bill.created_at))
            .first()
        )
        if last_bill and last_bill.bill_number:
            try:
                # Extract sequence number from e.g. INV-2026-000123
                parts = last_bill.bill_number.split("-")
                seq = int(parts[-1]) + 1
            except (ValueError, IndexError):
                seq = 100
        else:
            seq = 100

        return f"INV-{current_year}-{seq:06d}"

    @staticmethod
    def calculate_session_bill(
        db: Session,
        session_id: str,
        discount_type: str = "NONE",
        discount_value: float = 0.0,
        discount_reason: Optional[str] = None,
        service_charge_rate: float = 0.0,
        allow_unresolved_override: bool = False
    ) -> Dict[str, Any]:
        """Loads session, orders, items, excludes cancelled, applies price snapshots,
        and calculates subtotal, discounts, taxes, service charge, rounding, and grand total."""

        session = db.query(TableSession).filter(TableSession.id == session_id).first()
        if not session:
            raise ValueError("Table session not found.")

        restaurant = db.query(Restaurant).filter(Restaurant.id == session.restaurant_id).first()
        if not restaurant:
            raise ValueError("Restaurant not found.")

        currency = restaurant.currency or "INR"

        # Fetch session orders (fallback to table_id query if session.orders relationship is empty)
        session_orders = list(session.orders) if session.orders else []
        if not session_orders:
            session_orders = db.query(Order).filter(
                Order.table_id == session.table_id,
                Order.status != "Cancelled"
            ).all()

        # 1. Unresolved orders / items check
        unresolved_orders = []
        for order in session_orders:
            if order.status in ["Cancelled"]:
                continue
            if order.status in ["Waiting for Order", "Order Confirmed", "Accepted", "Preparing"]:
                ord_num = getattr(order, "order_number", 1000)
                unresolved_orders.append({
                    "order_id": order.id,
                    "order_number": ord_num,
                    "status": order.status,
                    "reason": f"Order #{ord_num} is currently '{order.status}'."
                })
            else:
                preparing_items = [i for i in order.items if i.status in ["Pending", "Preparing"]]
                if preparing_items:
                    ord_num = getattr(order, "order_number", 1000)
                    unresolved_orders.append({
                        "order_id": order.id,
                        "order_number": ord_num,
                        "status": "Items Preparing",
                        "reason": f"Order #{ord_num} has {len(preparing_items)} items still being prepared."
                    })

        if unresolved_orders and not allow_unresolved_override:
            raise ValueError(f"Cannot generate bill. {len(unresolved_orders)} order(s) still active/preparing.")

        # 2. Collect valid order items across all non-cancelled orders of the session
        valid_items_data = []
        subtotal = 0.0

        for order in session_orders:
            if order.status in ["Cancelled"]:
                continue

            for item in order.items:
                if getattr(item, "status", "Served") in ["Cancelled"]:
                    continue

                dish_name = getattr(item, "dish_name_snapshot", None) or (item.dish.name if item.dish else "Dish")
                unit_price = getattr(item, "unit_price_snapshot", None) or item.unit_price
                qty = item.quantity
                item_subtotal = round(unit_price * qty, 2)
                subtotal += item_subtotal

                valid_items_data.append({
                    "order_id": order.id,
                    "order_item_id": item.id,
                    "dish_id": item.dish_id,
                    "dish_name_snapshot": dish_name,
                    "quantity": qty,
                    "unit_price": unit_price,
                    "subtotal": item_subtotal
                })

        subtotal = round(subtotal, 2)

        # 3. Calculate Discount
        discount_amount = 0.0
        if discount_type == "PERCENTAGE" and discount_value > 0:
            discount_amount = round(subtotal * (discount_value / 100.0), 2)
        elif discount_type == "FIXED_AMOUNT" and discount_value > 0:
            discount_amount = round(min(discount_value, subtotal), 2)

        taxable_amount = round(max(0.0, subtotal - discount_amount), 2)

        # 4. Calculate Tax Breakdown
        tax_rate, tax_amount, tax_breakdown = TaxCalculationService.calculate_taxes(
            db, session.restaurant_id, taxable_amount
        )

        # 5. Calculate Service Charge
        service_charge_amount = 0.0
        if service_charge_rate > 0:
            service_charge_amount = round(subtotal * (service_charge_rate / 100.0), 2)

        # 6. Calculate Mathematical Raw Total & Rounding
        raw_total = taxable_amount + tax_amount + service_charge_amount
        rounded_total = round(raw_total)
        rounding_amount = round(rounded_total - raw_total, 2)
        grand_total = float(rounded_total)

        return {
            "session_id": session.id,
            "session_number": session.session_number,
            "restaurant_id": session.restaurant_id,
            "table_id": session.table_id,
            "table_number": session.table.table_number if session.table else "N/A",
            "guest_count": session.guest_count,
            "waiter_name": session.waiter.full_name if session.waiter else "Staff",
            "currency": currency,
            "subtotal": subtotal,
            "discount_type": discount_type,
            "discount_value": discount_value,
            "discount_amount": discount_amount,
            "discount_reason": discount_reason,
            "service_charge_rate": service_charge_rate,
            "service_charge_amount": service_charge_amount,
            "taxable_amount": taxable_amount,
            "tax_rate": tax_rate,
            "tax_amount": tax_amount,
            "tax_breakdown": tax_breakdown,
            "rounding_amount": rounding_amount,
            "grand_total": grand_total,
            "unresolved_orders": unresolved_orders,
            "items": valid_items_data
        }

    @staticmethod
    def generate_bill(
        db: Session,
        session_id: str,
        created_by_user_id: Optional[str] = None,
        discount_type: str = "NONE",
        discount_value: float = 0.0,
        discount_reason: Optional[str] = None,
        service_charge_rate: float = 0.0,
        allow_unresolved_override: bool = False
    ) -> Bill:
        """Atomic, duplicate-protected bill generation."""
        session = db.query(TableSession).filter(TableSession.id == session_id).first()
        if not session:
            raise ValueError("Table session not found.")

        # Duplicate Bill Check: Return existing non-cancelled bill if already generated
        existing_bill = (
            db.query(Bill)
            .filter(Bill.session_id == session_id, Bill.status != "CANCELLED")
            .order_by(desc(Bill.created_at))
            .first()
        )
        if existing_bill:
            return existing_bill

        # Calculate exact billing figures
        calc = BillingCalculationService.calculate_session_bill(
            db=db,
            session_id=session_id,
            discount_type=discount_type,
            discount_value=discount_value,
            discount_reason=discount_reason,
            service_charge_rate=service_charge_rate,
            allow_unresolved_override=allow_unresolved_override
        )

        bill_num = BillingCalculationService.generate_bill_number(db, session.restaurant_id)

        bill = Bill(
            restaurant_id=session.restaurant_id,
            table_id=session.table_id,
            session_id=session.id,
            bill_number=bill_num,
            subtotal=calc["subtotal"],
            discount_type=calc["discount_type"],
            discount_value=calc["discount_value"],
            discount_amount=calc["discount_amount"],
            discount_reason=calc["discount_reason"],
            service_charge_rate=calc["service_charge_rate"],
            service_charge_amount=calc["service_charge_amount"],
            taxable_amount=calc["taxable_amount"],
            tax_rate=calc["tax_rate"],
            tax_amount=calc["tax_amount"],
            tax_breakdown=calc["tax_breakdown"],
            rounding_amount=calc["rounding_amount"],
            grand_total=calc["grand_total"],
            currency=calc["currency"],
            status="GENERATED",
            version=1,
            created_by=created_by_user_id
        )
        db.add(bill)
        db.flush()  # Flush to obtain bill.id for bill items

        # Create Bill Items
        for itm in calc["items"]:
            bill_item = BillItem(
                bill_id=bill.id,
                order_id=itm["order_id"],
                order_item_id=itm["order_item_id"],
                dish_id=itm["dish_id"],
                dish_name_snapshot=itm["dish_name_snapshot"],
                quantity=itm["quantity"],
                unit_price=itm["unit_price"],
                subtotal=itm["subtotal"],
                discount_amount=0.0,
                taxable_amount=itm["subtotal"],
                tax_amount=round(itm["subtotal"] * (calc["tax_rate"] / 100.0), 2),
                total_amount=round(itm["subtotal"] * (1 + calc["tax_rate"] / 100.0), 2)
            )
            db.add(bill_item)

        # Update Session status to BILL_REQUESTED / PAYMENT_PENDING
        session.status = "BILL_REQUESTED"

        # Log audit trail
        audit = AuditLog(
            user_id=created_by_user_id or "system",
            action="BILL_GENERATED",
            entity_type="Bill",
            entity_id=bill.id,
            old_value="DRAFT",
            new_value=f"GENERATED ({bill.bill_number}) — Total: {calc['currency']} {bill.grand_total}"
        )
        db.add(audit)

        db.commit()
        db.refresh(bill)

        # Send Notifications
        table_num = session.table.table_number if session.table else "N/A"
        NotificationService.notify(
            db=db,
            restaurant_id=session.restaurant_id,
            type="BILL_GENERATED",
            title=f"Bill Generated — Table {table_num}",
            message=f"Bill {bill.bill_number} generated for Table {table_num}. Total: {calc['currency']} {bill.grand_total}.",
            role_target="all",
            table_id=session.table_id
        )

        return bill
