from typing import Dict, Any, Optional, List
from sqlalchemy.orm import Session
from fastapi import HTTPException, status

from app.repositories.menu_repository import MenuRepository
from app.repositories.dish_repository import DishRepository
from app.routers.public_menu import format_dish


class AIService:

    @staticmethod
    def recommend(
        db: Session,
        qr_token: str,
        guest_count: int = 2,
        budget: Optional[float] = None,
        preferences: Optional[str] = None,
        diet: Optional[str] = None
    ) -> Dict[str, Any]:
        data = MenuRepository.get_table_and_restaurant_by_token(db, qr_token)
        if not data:
            raise HTTPException(
                status_code=status.HTTP_404_NOT_FOUND,
                detail="Invalid or inactive table QR code."
            )
        table, restaurant, floor = data
        currency = restaurant.currency or "₹"

        dishes = MenuRepository.get_published_dishes(db, restaurant.id)
        combos = MenuRepository.get_published_combos(db, restaurant.id)

        # Apply diet filter if specified
        if diet:
            dishes = [d for d in dishes if d.dish_type.lower() == diet.lower()]

        recommended_dishes = []
        total_estimated = 0.0

        if budget:
            # Pick combination under budget
            for d in dishes:
                if total_estimated + d.price <= budget:
                    recommended_dishes.append(d)
                    total_estimated += d.price
                if len(recommended_dishes) >= 4:
                    break
            reasoning = f"Custom curated {guest_count}-guest menu fitting within your target budget of {currency}{budget:.0f}."
        else:
            if guest_count >= 4:
                recommended_dishes = [d for d in dishes if d.chef_special or d.best_seller or "Full" in (d.portion_size or "")][:4]
                reasoning = f"Family & Group menu tailored with sharing portions suitable for {guest_count} guests."
            else:
                recommended_dishes = [d for d in dishes if d.chef_special or d.best_seller][:3]
                reasoning = f"Popular signature items portioned for {guest_count} diners."
            total_estimated = sum(d.price for d in recommended_dishes)

        if not recommended_dishes:
            recommended_dishes = dishes[:3]
            total_estimated = sum(d.price for d in recommended_dishes)

        # Pairings
        pairings = []
        for rd in recommended_dishes:
            if rd.pairings:
                for p in rd.pairings:
                    pd = next((d for d in dishes if d.id == p.recommended_dish_id), None)
                    if pd and pd not in recommended_dishes and pd not in pairings:
                        pairings.append(pd)

        return {
            "status": "success",
            "message": "AI recommendation generated",
            "table_number": table.table_number,
            "guest_count": guest_count,
            "reasoning": reasoning,
            "recommended_dishes": [format_dish(d) for d in recommended_dishes],
            "suggested_pairings": [format_dish(d) for d in pairings[:3]],
            "estimated_total": round(total_estimated, 2),
            "currency": currency
        }

    @staticmethod
    def explain(db: Session, qr_token: str, dish_id: str, question: str) -> Dict[str, Any]:
        data = MenuRepository.get_table_and_restaurant_by_token(db, qr_token)
        if not data:
            raise HTTPException(status_code=404, detail="Invalid QR token")
        table, restaurant, floor = data

        dish = DishRepository.get_by_id(db, dish_id)
        if not dish:
            raise HTTPException(status_code=404, detail="Dish not found")

        currency = restaurant.currency or "₹"
        ing_str = ", ".join([i.ingredient_name for i in dish.ingredients]) if dish.ingredients else "fresh ingredients"
        allergen_str = ", ".join(dish.nutrition.allergens) if (dish.nutrition and dish.nutrition.allergens) else "None reported"

        explanation = (
            f"✨ **{dish.name}** is a customer favorite at {restaurant.restaurant_name}.\n\n"
            f"• **Flavor & Description**: {dish.full_description or dish.short_description or 'Prepared fresh in house.'}\n"
            f"• **Spice Level**: {dish.spice_level}\n"
            f"• **Key Ingredients**: {ing_str}\n"
            f"• **Portion & Serves**: {dish.portion_size} ({dish.serves})\n"
            f"• **Allergens**: {allergen_str}\n"
            f"• **Price**: {currency}{dish.price}"
        )

        return {
            "status": "success",
            "message": "Dish explanation generated",
            "dish_name": dish.name,
            "explanation": explanation,
            "dish": format_dish(dish)
        }

    @staticmethod
    def compare(db: Session, qr_token: str, dish_a_id: str, dish_b_id: str) -> Dict[str, Any]:
        data = MenuRepository.get_table_and_restaurant_by_token(db, qr_token)
        if not data:
            raise HTTPException(status_code=404, detail="Invalid QR token")
        table, restaurant, floor = data

        dish_a = DishRepository.get_by_id(db, dish_a_id)
        dish_b = DishRepository.get_by_id(db, dish_b_id)

        if not dish_a or not dish_b:
            raise HTTPException(status_code=404, detail="One or both dishes not found")

        currency = restaurant.currency or "₹"
        comparison_summary = (
            f"⚖️ **Comparison: {dish_a.name} vs {dish_b.name}**\n\n"
            f"• **Price**: {dish_a.name} ({currency}{dish_a.price}) | {dish_b.name} ({currency}{dish_b.price})\n"
            f"• **Spice Level**: {dish_a.name} ({dish_a.spice_level}) | {dish_b.name} ({dish_b.spice_level})\n"
            f"• **Portion**: {dish_a.name} ({dish_a.portion_size}) | {dish_b.name} ({dish_b.portion_size})\n"
            f"• **Dietary**: {dish_a.name} ({dish_a.dish_type}) | {dish_b.name} ({dish_b.dish_type})\n"
        )

        return {
            "status": "success",
            "message": "Dish comparison generated",
            "comparison": comparison_summary,
            "dish_a": format_dish(dish_a),
            "dish_b": format_dish(dish_b)
        }
