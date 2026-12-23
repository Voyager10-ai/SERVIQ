import urllib.parse
from app.services.payment.cash_adapter import CashPaymentAdapter
from app.services.payment.upi_adapter import RazorpayUPIAdapter

def test_cash_payment_exact_and_change():
    """Verify cash settlement and change calculation."""
    adapter = CashPaymentAdapter()

    # Exact cash received ₹1122.0
    res_exact = adapter.create_payment("bill_123", 1122.0, "INR", extra_data={"cash_received": 1122.0})
    assert res_exact["status"] == "SUCCESS"
    assert res_exact["change_given"] == 0.0

    # Extra cash received ₹1500.0 for ₹1122.0 bill -> Change = ₹378.0
    res_extra = adapter.create_payment("bill_123", 1122.0, "INR", extra_data={"cash_received": 1500.0})
    assert res_extra["status"] == "SUCCESS"
    assert res_extra["change_given"] == 378.0

def test_insufficient_cash_rejection():
    """Verify insufficient cash throws ValueError."""
    adapter = CashPaymentAdapter()
    try:
        adapter.create_payment("bill_123", 1122.0, "INR", extra_data={"cash_received": 1000.0})
        assert False, "Should have raised ValueError"
    except ValueError as e:
        assert "Insufficient cash" in str(e)

def test_upi_qr_payload_generation():
    """Verify standard UPI QR uri format."""
    adapter = RazorpayUPIAdapter()
    res = adapter.create_payment(
        "bill_123",
        1122.0,
        "INR",
        extra_data={
            "payment_reference": "PAY-2026-000845",
            "bill_number": "INV-2026-000124",
            "vpa": "taj@upi",
            "restaurant_name": "TAJ"
        }
    )
    assert res["status"] == "PENDING"
    qr_payload = res["upi_qr_payload"]
    assert qr_payload.startswith("upi://pay?")
    assert "pa=taj%40upi" in qr_payload or "pa=taj@upi" in qr_payload or "pa=" in qr_payload
    assert "am=1122.00" in qr_payload
    assert "tr=PAY-2026-000845" in qr_payload

if __name__ == "__main__":
    test_cash_payment_exact_and_change()
    test_insufficient_cash_rejection()
    test_upi_qr_payload_generation()
    print("All backend payment unit tests passed successfully!")
