import time
from typing import Dict, Any, Optional
from sqlalchemy.orm import Session
from fastapi import HTTPException, status

from app.repositories.menu_repository import MenuRepository
from app.routers.public_menu import format_dish

# Simple In-Memory Cache (TTL: 300 seconds / 5 minutes)
_MENU_CACHE: Dict[str, Dict[str, Any]] = {}
CACHE_TTL_SECONDS = 300


class MenuService:

    @staticmethod
    def get_validated_menu(db: Session, token: str) -> Dict[str, Any]:
        now = time.time()

        # Check Cache
        if token in _MENU_CACHE:
            cached_data, cached_time = _MENU_CACHE[token]["data"], _MENU_CACHE[token]["timestamp"]
            if now - cached_time < CACHE_TTL_SECONDS:
                return cached_data

        data = MenuRepository.get_table_and_restaurant_by_token(db, token)
        if not data:
            raise HTTPException(
                status_code=status.HTTP_404_NOT_FOUND,
                detail="This table QR Code is invalid or inactive. Please contact restaurant staff."
            )

        table, restaurant, floor = data

        categories = MenuRepository.get_published_categories(db, restaurant.id)
        dishes = MenuRepository.get_published_dishes(db, restaurant.id)
        combos = MenuRepository.get_published_combos(db, restaurant.id)

        categories_resp = []
        for cat in categories:
            d_count = sum(1 for d in dishes if d.category_id == cat.id)
            categories_resp.append({
                "id": cat.id,
                "name": cat.name,
                "description": cat.description,
                "image": cat.image,
                "display_order": cat.display_order,
                "dish_count": d_count
            })

        combos_resp = []
        for combo in combos:
            items = []
            for item in combo.items:
                items.append({
                    "id": item.id,
                    "dish_id": item.dish_id,
                    "quantity": item.quantity,
                    "dish_name": item.dish.name if item.dish else None,
                    "dish_price": item.dish.price if item.dish else None,
                    "dish_image": item.dish.image if item.dish else None,
                })
            combos_resp.append({
                "id": combo.id,
                "name": combo.name,
                "description": combo.description,
                "price": combo.price,
                "image": combo.image,
                "availability": getattr(combo, "availability", "Available"),
                "items": items
            })

        response = {
            "status": "success",
            "message": "Public menu loaded successfully",
            "restaurant": {
                "id": restaurant.id,
                "name": restaurant.restaurant_name,
                "type": restaurant.restaurant_type,
                "logo": restaurant.logo_url,
                "currency": restaurant.currency or "₹",
                "opening_time": restaurant.opening_time,
                "closing_time": restaurant.closing_time,
                "address": f"{restaurant.address}, {restaurant.city}"
            },
            "table": {
                "id": table.id,
                "table_number": table.table_number,
                "capacity": table.capacity,
                "floor_name": floor.name if floor else "Main Area"
            },
            "categories": categories_resp,
            "dishes": [format_dish(d) for d in dishes],
            "combos": combos_resp
        }

        # Save to Cache
        _MENU_CACHE[token] = {"data": response, "timestamp": now}
        return response

    @staticmethod
    def clear_cache(token: Optional[str] = None):
        if token and token in _MENU_CACHE:
            del _MENU_CACHE[token]
        else:
            _MENU_CACHE.clear()
