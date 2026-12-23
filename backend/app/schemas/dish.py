from datetime import datetime
from typing import Optional, List
from pydantic import BaseModel, Field, field_validator

class DishImageBase(BaseModel):
    image_url: str
    display_order: int = 0

class DishImageResponse(DishImageBase):
    id: str
    dish_id: str

    class Config:
        from_attributes = True


class DishIngredientBase(BaseModel):
    ingredient_name: str = Field(..., min_length=1, max_length=100)
    quantity: Optional[str] = Field(None, max_length=50)

class DishIngredientCreate(DishIngredientBase):
    pass

class DishIngredientResponse(DishIngredientBase):
    id: str
    dish_id: str

    class Config:
        from_attributes = True


class NutritionBase(BaseModel):
    calories: Optional[float] = Field(None, ge=0)
    protein: Optional[float] = Field(None, ge=0)
    carbs: Optional[float] = Field(None, ge=0)
    fat: Optional[float] = Field(None, ge=0)
    fiber: Optional[float] = Field(None, ge=0)
    sugar: Optional[float] = Field(None, ge=0)
    sodium: Optional[float] = Field(None, ge=0)
    allergens: Optional[List[str]] = []

class NutritionCreate(NutritionBase):
    pass

class NutritionResponse(NutritionBase):
    id: str
    dish_id: str

    class Config:
        from_attributes = True


class DishBase(BaseModel):
    name: str = Field(..., min_length=1, max_length=150)
    category_id: str
    short_description: Optional[str] = Field(None, max_length=255)
    full_description: Optional[str] = Field(None, max_length=1000)
    price: float = Field(..., ge=0)
    discount_price: Optional[float] = Field(None, ge=0)
    image: Optional[str] = None
    dish_type: str = Field("Veg", description="Veg, Non Veg, Vegan, Jain, Egg")
    spice_level: str = Field("Medium", description="Mild, Medium, Hot, Very Hot")
    portion_size: str = Field("Single", description="Single, Half, Full, Family")
    serves: str = Field("1 Person", description="1 Person, 2 People, 4 People, 6 People")
    preparation_notes: Optional[str] = None
    availability: str = Field("Available", description="Available, Out of Stock, Lunch Only, Dinner Only, Weekends Only")
    is_active: bool = True
    status: str = Field("Published", description="Published, Draft, Hidden")
    chef_special: bool = False
    best_seller: bool = False
    trending: bool = False
    recommended: bool = False
    new_arrival: bool = False
    display_priority: int = 0

    @field_validator('discount_price')
    def validate_discount_price(cls, v, values):
        if v is not None and 'price' in values.data and v > values.data['price']:
            raise ValueError('discount_price cannot be greater than regular price')
        return v


class DishCreate(DishBase):
    ingredients: Optional[List[DishIngredientCreate]] = []
    nutrition: Optional[NutritionCreate] = None
    pairing_dish_ids: Optional[List[str]] = []


class DishUpdate(BaseModel):
    name: Optional[str] = Field(None, min_length=1, max_length=150)
    category_id: Optional[str] = None
    short_description: Optional[str] = None
    full_description: Optional[str] = None
    price: Optional[float] = Field(None, ge=0)
    discount_price: Optional[float] = Field(None, ge=0)
    image: Optional[str] = None
    dish_type: Optional[str] = None
    spice_level: Optional[str] = None
    portion_size: Optional[str] = None
    serves: Optional[str] = None
    preparation_notes: Optional[str] = None
    availability: Optional[str] = None
    is_active: Optional[bool] = None
    status: Optional[str] = None
    chef_special: Optional[bool] = None
    best_seller: Optional[bool] = None
    trending: Optional[bool] = None
    recommended: Optional[bool] = None
    new_arrival: Optional[bool] = None
    display_priority: Optional[int] = None
    ingredients: Optional[List[DishIngredientCreate]] = None
    nutrition: Optional[NutritionCreate] = None
    pairing_dish_ids: Optional[List[str]] = None


class DishAvailabilityUpdate(BaseModel):
    availability: str


class DishStatusUpdate(BaseModel):
    status: str


class BulkActionRequest(BaseModel):
    action: str = Field(..., description="hide, publish, delete, move_category, change_availability, change_status")
    dish_ids: List[str]
    target_category_id: Optional[str] = None
    target_availability: Optional[str] = None
    target_status: Optional[str] = None


class DishResponse(DishBase):
    id: str
    restaurant_id: str
    created_at: datetime
    updated_at: datetime
    images: List[DishImageResponse] = []
    ingredients: List[DishIngredientResponse] = []
    nutrition: Optional[NutritionResponse] = None
    pairing_dish_ids: List[str] = []

    class Config:
        from_attributes = True

