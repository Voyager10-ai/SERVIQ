from typing import Optional, List, Dict, Any
from datetime import datetime
from pydantic import BaseModel, Field


class BillPreviewRequest(BaseModel):
    session_id: str
    discount_type: Optional[str] = "NONE"  # PERCENTAGE, FIXED_AMOUNT, NONE
    discount_value: Optional[float] = 0.0
    discount_reason: Optional[str] = None
    service_charge_rate: Optional[float] = 0.0
    allow_unresolved_override: Optional[bool] = False


class BillGenerateRequest(BaseModel):
    session_id: str
    discount_type: Optional[str] = "NONE"
    discount_value: Optional[float] = 0.0
    discount_reason: Optional[str] = None
    service_charge_rate: Optional[float] = 0.0
    allow_unresolved_override: Optional[bool] = False


class BillDiscountRequest(BaseModel):
    discount_type: str  # PERCENTAGE, FIXED_AMOUNT, NONE
    discount_value: float
    discount_reason: Optional[str] = None


class BillCancelRequest(BaseModel):
    reason: str = Field(..., min_length=3, description="Reason for cancelling the bill")


class TaxSettingCreate(BaseModel):
    name: str
    rate: float
    tax_type: Optional[str] = "PERCENTAGE"
    is_active: Optional[bool] = True


class TaxSettingUpdate(BaseModel):
    name: Optional[str] = None
    rate: Optional[float] = None
    tax_type: Optional[str] = None
    is_active: Optional[bool] = None


class TaxSettingResponse(BaseModel):
    id: str
    restaurant_id: str
    name: str
    rate: float
    tax_type: str
    is_active: bool
    created_at: datetime

    class Config:
        from_attributes = True


class BillItemResponse(BaseModel):
    id: str
    bill_id: str
    order_id: str
    order_item_id: str
    dish_id: str
    dish_name_snapshot: str
    quantity: int
    unit_price: float
    subtotal: float
    discount_amount: float
    taxable_amount: float
    tax_amount: float
    total_amount: float

    class Config:
        from_attributes = True


class BillResponse(BaseModel):
    id: str
    restaurant_id: str
    branch_id: Optional[str] = None
    table_id: str
    session_id: str
    bill_number: str
    table_number: Optional[str] = None
    subtotal: float
    discount_type: str
    discount_value: float
    discount_amount: float
    discount_reason: Optional[str] = None
    service_charge_rate: float
    service_charge_amount: float
    taxable_amount: float
    tax_rate: float
    tax_amount: float
    tax_breakdown: Optional[Any] = None
    rounding_amount: float
    grand_total: float
    currency: str
    status: str
    cancellation_reason: Optional[str] = None
    version: int
    created_by: Optional[str] = None
    created_at: datetime
    updated_at: datetime
    items: List[BillItemResponse] = []

    class Config:
        from_attributes = True


class BillListResponse(BaseModel):
    status: str
    count: int
    total_billed_today: float
    average_bill_value: float
    pending_bills_count: int
    bills: List[Dict[str, Any]]
