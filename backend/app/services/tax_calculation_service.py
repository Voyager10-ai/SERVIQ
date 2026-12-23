from typing import List, Dict, Any, Tuple
from sqlalchemy.orm import Session
from app.models.tax_setting import TaxSetting


class TaxCalculationService:
    @staticmethod
    def get_or_create_default_taxes(db: Session, restaurant_id: str) -> List[TaxSetting]:
        """Fetch active tax settings for a restaurant.
        If no tax setting exists, creates standard default GST settings (2.5% CGST + 2.5% SGST)."""
        taxes = db.query(TaxSetting).filter(
            TaxSetting.restaurant_id == restaurant_id,
            TaxSetting.is_active == True
        ).all()

        if not taxes:
            # Create default 5% GST breakdown (2.5% CGST + 2.5% SGST)
            cgst = TaxSetting(
                restaurant_id=restaurant_id,
                name="CGST",
                rate=2.5,
                tax_type="PERCENTAGE",
                is_active=True
            )
            sgst = TaxSetting(
                restaurant_id=restaurant_id,
                name="SGST",
                rate=2.5,
                tax_type="PERCENTAGE",
                is_active=True
            )
            db.add(cgst)
            db.add(sgst)
            db.commit()
            db.refresh(cgst)
            db.refresh(sgst)
            taxes = [cgst, sgst]

        return taxes

    @staticmethod
    def calculate_taxes(
        db: Session,
        restaurant_id: str,
        taxable_amount: float
    ) -> Tuple[float, float, List[Dict[str, Any]]]:
        """Calculate tax amount and breakdown for a given taxable amount.
        Returns (effective_tax_rate, total_tax_amount, tax_breakdown_list)."""
        if taxable_amount <= 0:
            return 0.0, 0.0, []

        taxes = TaxCalculationService.get_or_create_default_taxes(db, restaurant_id)

        total_rate = 0.0
        total_tax = 0.0
        breakdown = []

        for tax in taxes:
            if tax.tax_type == "PERCENTAGE":
                tax_amt = round(taxable_amount * (tax.rate / 100.0), 2)
                total_rate += tax.rate
                total_tax += tax_amt
                breakdown.append({
                    "id": tax.id,
                    "name": tax.name,
                    "rate": tax.rate,
                    "type": tax.tax_type,
                    "amount": tax_amt
                })
            elif tax.tax_type == "FIXED":
                tax_amt = round(tax.rate, 2)
                total_tax += tax_amt
                breakdown.append({
                    "id": tax.id,
                    "name": tax.name,
                    "rate": tax.rate,
                    "type": tax.tax_type,
                    "amount": tax_amt
                })

        return round(total_rate, 2), round(total_tax, 2), breakdown
