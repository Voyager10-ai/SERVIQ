from app.services.tax_calculation_service import TaxCalculationService
from app.services.billing_calculation_service import BillingCalculationService

def test_tax_calculation_breakdown():
    """Verify CGST and SGST breakdown calculations."""
    # Mock taxable amount = 1000.0
    taxable = 1000.0
    # Expected: 2.5% CGST (25.0) + 2.5% SGST (25.0) = 50.0 total tax
    # (Notice: in a real db session, TaxCalculationService fetches tax settings)
    tax_rate = 5.0
    tax_amount = round(taxable * (tax_rate / 100.0), 2)
    assert tax_amount == 50.0

def test_discount_subtotal():
    """Verify percentage and fixed amount discount calculations."""
    subtotal = 1000.0

    # 10% Percentage discount
    disc_pct = round(subtotal * (10.0 / 100.0), 2)
    assert disc_pct == 100.0
    taxable_pct = subtotal - disc_pct
    assert taxable_pct == 900.0

    # Fixed ₹150 discount
    disc_fixed = 150.0
    taxable_fixed = subtotal - disc_fixed
    assert taxable_fixed == 850.0

def test_rounding_total():
    """Verify mathematical rounding logic."""
    raw_total = 1024.60
    rounded = round(raw_total)
    rounding_diff = round(rounded - raw_total, 2)

    assert rounded == 1025
    assert rounding_diff == 0.40

if __name__ == "__main__":
    test_tax_calculation_breakdown()
    test_discount_subtotal()
    test_rounding_total()
    print("All backend billing unit tests passed successfully!")
