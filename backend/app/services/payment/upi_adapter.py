import urllib.parse
from typing import Dict, Any, Optional
from app.services.payment.payment_gateway import PaymentGateway


class RazorpayUPIAdapter(PaymentGateway):
    def create_payment(
        self,
        bill_id: str,
        amount: float,
        currency: str,
        idempotency_key: Optional[str] = None,
        extra_data: Optional[Dict[str, Any]] = None
    ) -> Dict[str, Any]:
        pay_ref = extra_data.get("payment_reference", f"PAY-UPI-{bill_id[:8]}") if extra_data else f"PAY-UPI-{bill_id[:8]}"
        bill_number = extra_data.get("bill_number", "INV-2026") if extra_data else "INV-2026"
        vpa = extra_data.get("vpa", "serviq.restaurant@upi") if extra_data else "serviq.restaurant@upi"
        restaurant_name = extra_data.get("restaurant_name", "ServIQ Restaurant") if extra_data else "ServIQ Restaurant"

        # Format standard UPI URI (compatible with GPay, PhonePe, Paytm, BHIM)
        upi_params = {
            "pa": vpa,
            "pn": restaurant_name,
            "am": f"{amount:.2f}",
            "cu": currency,
            "tr": pay_ref,
            "tn": f"Bill {bill_number}"
        }
        upi_qr_payload = "upi://pay?" + urllib.parse.urlencode(upi_params)

        return {
            "status": "PENDING",
            "provider": "RAZORPAY",
            "provider_transaction_id": f"rzp_upi_{pay_ref}",
            "upi_qr_payload": upi_qr_payload,
            "vpa": vpa,
            "message": "UPI QR generated. Scan with any UPI app."
        }

    def verify_payment(
        self,
        payment_reference: str,
        provider_transaction_id: Optional[str] = None
    ) -> Dict[str, Any]:
        return {"status": "SUCCESS", "verified": True}

    def get_payment_status(self, payment_reference: str) -> Dict[str, Any]:
        return {"status": "PENDING"}
