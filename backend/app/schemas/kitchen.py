from typing import Optional, List
from pydantic import BaseModel, Field
from datetime import datetime


# Kitchen Station Schemas
class KitchenStationCreate(BaseModel):
    name: str = Field(..., min_length=2, max_length=100)
    description: Optional[str] = None
    is_active: bool = True


class KitchenStationUpdate(BaseModel):
    name: Optional[str] = None
    description: Optional[str] = None
    is_active: Optional[bool] = None


class KitchenStationResponse(BaseModel):
    id: str
    restaurant_id: str
    name: str
    description: Optional[str] = None
    is_active: bool
    created_at: datetime
    updated_at: datetime

    model_config = {"from_attributes": True}


# Kitchen Action Requests
class AcceptOrderRequest(BaseModel):
    notes: Optional[str] = None


class CancelOrderRequest(BaseModel):
    reason: str = Field(..., min_length=3, description="Cancellation reason required")


class CancelItemRequest(BaseModel):
    reason: str = Field(..., min_length=3, description="Reason for marking item unavailable or cancelling")


class UpdatePriorityRequest(BaseModel):
    priority: str = Field(..., pattern="^(normal|high|urgent)$")


class UpdateItemStatusRequest(BaseModel):
    status: str = Field(..., pattern="^(Pending|Preparing|Ready|Served|Cancelled)$")


class KitchenLoginRequest(BaseModel):
    employee_id: str
    password: str
    station_id: Optional[str] = None


# Audit Log Schema
class AuditLogResponse(BaseModel):
    id: str
    user_id: Optional[str] = None
    user_name: Optional[str] = "System"
    action: str
    entity_type: str
    entity_id: str
    old_value: Optional[str] = None
    new_value: Optional[str] = None
    timestamp: datetime

    model_config = {"from_attributes": True}
