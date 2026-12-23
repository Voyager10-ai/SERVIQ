import re
import uuid
from typing import List, Optional
from fastapi import APIRouter, Depends, HTTPException, status, Query
from pydantic import BaseModel, Field
from sqlalchemy.orm import Session
from sqlalchemy import or_, func

from app.database import get_db
from app.models.restaurant import Restaurant
from app.models.floor import Floor
from app.models.table import Table
from app.models.category import Category
from app.models.dish import Dish
from app.models.combo import Combo, ComboItem
from app.models.review import Review
from app.models.customer_session import CustomerSession
from app.models.qr_analytics import QRAnalytics

router = APIRouter(prefix="/public/menu", tags=["Public QR Menu"])


# ─── Request / Response Schemas ───────────────────────────────

class AIAssistantRequest(BaseModel):
    query: str
    guest_count: Optional[int] = 2
    budget: Optional[float] = None
    dining_mode: Optional[str] = None
    dietary_preference: Optional[str] = None
    compare_dish_id: Optional[str] = None


class SessionCreateRequest(BaseModel):
    guest_count: Optional[int] = 2
    device_type: Optional[str] = None


class AnalyticsEventRequest(BaseModel):
    event_type: str = "QR_SCANNED"
    device_type: Optional[str] = None


# ─── Helpers ──────────────────────────────────────────────────

def get_table_by_token(token: str, db: Session) -> tuple[Table, Restaurant, Floor]:
    """Validate QR token and return table, restaurant, floor.
    Checks: token exists, table not disabled, restaurant active."""
    table = db.query(Table).filter(Table.qr_token == token).first()
    if not table:
        raise HTTPException(
            status_code=status.HTTP_404_NOT_FOUND,
            detail="This table QR Code is invalid or inactive. Please contact restaurant staff."
        )

    if table.status == "Disabled":
        raise HTTPException(
            status_code=status.HTTP_400_BAD_REQUEST,
            detail="This table is currently disabled. Please contact restaurant staff."
        )

    restaurant = db.query(Restaurant).filter(Restaurant.id == table.restaurant_id).first()
    if not restaurant or (restaurant.owner and not restaurant.owner.is_active):
        raise HTTPException(
            status_code=status.HTTP_404_NOT_FOUND,
            detail="Restaurant is currently inactive or unavailable."
        )

    floor = db.query(Floor).filter(Floor.id == table.floor_id).first()
    return table, restaurant, floor


def format_dish(dish: Dish, include_reviews: bool = False) -> dict:
    """Format a Dish ORM object into a safe public dict."""
    result = {
        "id": dish.id,
        "category_id": dish.category_id,
        "name": dish.name,
        "short_description": dish.short_description,
        "full_description": dish.full_description,
        "price": dish.price,
        "discount_price": dish.discount_price,
        "image": dish.image,
        "dish_type": dish.dish_type,
        "spice_level": dish.spice_level,
        "portion_size": dish.portion_size,
        "serves": dish.serves,
        "preparation_notes": dish.preparation_notes or "Prepared fresh after your order.",
        "availability": dish.availability,
        "status": getattr(dish, "status", "Published"),
        "chef_special": dish.chef_special,
        "best_seller": dish.best_seller,
        "trending": dish.trending,
        "recommended": getattr(dish, "recommended", False),
        "new_arrival": getattr(dish, "new_arrival", False),
        "display_priority": dish.display_priority,
        "images": [{"id": img.id, "image_url": img.image_url, "display_order": img.display_order} for img in dish.images],
        "ingredients": [{"id": ing.id, "ingredient_name": ing.ingredient_name, "quantity": ing.quantity} for ing in dish.ingredients],
        "nutrition": {
            "calories": dish.nutrition.calories,
            "protein": dish.nutrition.protein,
            "carbs": dish.nutrition.carbs,
            "fat": dish.nutrition.fat,
            "fiber": getattr(dish.nutrition, "fiber", None),
            "sugar": getattr(dish.nutrition, "sugar", None),
            "sodium": getattr(dish.nutrition, "sodium", None),
            "allergens": dish.nutrition.allergens or []
        } if dish.nutrition else None,
        "pairing_dish_ids": [p.recommended_dish_id for p in dish.pairings] if dish.pairings else []
    }

    if include_reviews:
        reviews = dish.reviews[:10] if dish.reviews else []
        avg_rating = sum(r.rating for r in dish.reviews) / len(dish.reviews) if dish.reviews else 0
        result["reviews"] = {
            "average_rating": round(avg_rating, 1),
            "total_count": len(dish.reviews) if dish.reviews else 0,
            "items": [
                {
                    "id": r.id,
                    "customer_name": r.customer_name,
                    "rating": r.rating,
                    "review": r.review,
                    "owner_reply": r.owner_reply,
                    "created_at": r.created_at.isoformat() if r.created_at else None
                }
                for r in reviews
            ]
        }

    return result


def get_published_dishes_query(db: Session, restaurant_id: str):
    """Base query for published, active dishes of a restaurant."""
    return db.query(Dish).filter(
        Dish.restaurant_id == restaurant_id,
        Dish.is_active == True,
        Dish.status == "Published"
    )


def apply_sorting(query, sort: Optional[str]):
    """Apply sorting to a dish query."""
    if sort == "popular":
        return query.order_by(Dish.best_seller.desc(), Dish.trending.desc(), Dish.display_priority.asc())
    elif sort == "top_rated":
        return query.order_by(Dish.chef_special.desc(), Dish.best_seller.desc(), Dish.display_priority.asc())
    elif sort == "price_low":
        return query.order_by(Dish.price.asc())
    elif sort == "price_high":
        return query.order_by(Dish.price.desc())
    elif sort == "newest":
        return query.order_by(Dish.created_at.desc())
    else:
        # Default: recommended
        return query.order_by(Dish.recommended.desc(), Dish.best_seller.desc(), Dish.display_priority.asc(), Dish.name.asc())


# ─── Endpoints ────────────────────────────────────────────────

@router.get("/validate/{token}")
def validate_qr_token(token: str, db: Session = Depends(get_db)):
    """Validate a QR token and return table + restaurant metadata.
    Also checks if the restaurant is currently closed."""
    table, restaurant, floor = get_table_by_token(token, db)

    is_closed = restaurant.operating_status in ("CLOSED", "PAUSED")

    return {
        "valid": True,
        "is_closed": is_closed,
        "operating_status": restaurant.operating_status,
        "table_id": table.id,
        "table_number": table.table_number,
        "capacity": table.capacity,
        "notes": table.notes,
        "floor_name": floor.name if floor else "Main Dining Area",
        "restaurant_id": restaurant.id,
        "restaurant_name": restaurant.restaurant_name,
        "restaurant_type": restaurant.restaurant_type,
        "logo_url": restaurant.logo_url,
        "currency": restaurant.currency or "₹",
        "opening_time": restaurant.opening_time,
        "closing_time": restaurant.closing_time,
        "address": f"{restaurant.address}, {restaurant.city}",
        "detected_guests_placeholder": table.capacity or 2
    }


@router.get("/{token}")
def get_public_menu(token: str, db: Session = Depends(get_db)):
    """Get the full public menu for a restaurant via QR token."""
    table, restaurant, floor = get_table_by_token(token, db)

    # Categories
    categories = db.query(Category).filter(
        Category.restaurant_id == restaurant.id,
        Category.is_active == True,
        Category.status != "Hidden"
    ).order_by(Category.display_order.asc(), Category.name.asc()).all()

    categories_response = []
    for cat in categories:
        dish_count = db.query(Dish).filter(
            Dish.category_id == cat.id,
            Dish.is_active == True,
            Dish.status == "Published"
        ).count()
        categories_response.append({
            "id": cat.id,
            "name": cat.name,
            "description": cat.description,
            "image": cat.image,
            "display_order": cat.display_order,
            "dish_count": dish_count
        })

    # Dishes
    dishes = db.query(Dish).filter(
        Dish.restaurant_id == restaurant.id,
        Dish.is_active == True,
        Dish.status == "Published"
    ).order_by(Dish.display_priority.asc(), Dish.name.asc()).all()

    formatted_dishes = [format_dish(d) for d in dishes]

    # Combos
    combos = db.query(Combo).filter(
        Combo.restaurant_id == restaurant.id,
        Combo.is_active == True
    ).order_by(Combo.created_at.desc()).all()

    combos_response = []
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
        combos_response.append({
            "id": combo.id,
            "name": combo.name,
            "description": combo.description,
            "price": combo.price,
            "image": combo.image,
            "availability": getattr(combo, "availability", "Available"),
            "items": items
        })

    return {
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
        "categories": categories_response,
        "dishes": formatted_dishes,
        "combos": combos_response
    }


# ─── Granular Endpoints ──────────────────────────────────────

@router.get("/{token}/categories")
def get_categories(token: str, db: Session = Depends(get_db)):
    """Get all active categories for a restaurant."""
    table, restaurant, floor = get_table_by_token(token, db)

    categories = db.query(Category).filter(
        Category.restaurant_id == restaurant.id,
        Category.is_active == True,
        Category.status != "Hidden"
    ).order_by(Category.display_order.asc(), Category.name.asc()).all()

    result = []
    for cat in categories:
        dish_count = get_published_dishes_query(db, restaurant.id).filter(
            Dish.category_id == cat.id
        ).count()
        result.append({
            "id": cat.id,
            "name": cat.name,
            "description": cat.description,
            "image": cat.image,
            "display_order": cat.display_order,
            "dish_count": dish_count
        })

    return {"categories": result, "restaurant_name": restaurant.restaurant_name}


@router.get("/{token}/categories/{category_id}")
def get_category_dishes(
    token: str,
    category_id: str,
    sort: Optional[str] = Query(None, description="Sort: recommended, popular, top_rated, price_low, price_high, newest"),
    diet: Optional[str] = Query(None, description="Filter: Veg, Non Veg, Vegan, Jain, Egg"),
    db: Session = Depends(get_db)
):
    """Get dishes for a specific category. Validates category belongs to this restaurant."""
    table, restaurant, floor = get_table_by_token(token, db)

    # Validate category belongs to this restaurant
    category = db.query(Category).filter(
        Category.id == category_id,
        Category.restaurant_id == restaurant.id,
        Category.is_active == True
    ).first()
    if not category:
        raise HTTPException(status_code=404, detail="Category not found or not available.")

    query = get_published_dishes_query(db, restaurant.id).filter(Dish.category_id == category_id)

    if diet:
        query = query.filter(Dish.dish_type == diet)

    query = apply_sorting(query, sort)
    dishes = query.all()

    return {
        "category": {
            "id": category.id,
            "name": category.name,
            "description": category.description,
            "image": category.image,
        },
        "dishes": [format_dish(d) for d in dishes],
        "total": len(dishes)
    }


@router.get("/{token}/dishes/{dish_id}")
def get_dish_detail(token: str, dish_id: str, db: Session = Depends(get_db)):
    """Get full dish details including reviews. Validates dish belongs to this restaurant."""
    table, restaurant, floor = get_table_by_token(token, db)

    dish = db.query(Dish).filter(
        Dish.id == dish_id,
        Dish.restaurant_id == restaurant.id,
        Dish.is_active == True,
        Dish.status == "Published"
    ).first()
    if not dish:
        raise HTTPException(status_code=404, detail="Dish not found or not available.")

    # Get pairings as full dish objects
    pairing_ids = [p.recommended_dish_id for p in dish.pairings] if dish.pairings else []
    pairing_dishes = []
    if pairing_ids:
        pairings = get_published_dishes_query(db, restaurant.id).filter(Dish.id.in_(pairing_ids)).all()
        pairing_dishes = [format_dish(p) for p in pairings]

    result = format_dish(dish, include_reviews=True)
    result["pairing_dishes"] = pairing_dishes
    result["currency"] = restaurant.currency or "₹"

    return result


@router.get("/{token}/search")
def search_menu(
    token: str,
    q: str = Query("", description="Search query"),
    diet: Optional[str] = Query(None),
    sort: Optional[str] = Query(None),
    db: Session = Depends(get_db)
):
    """Search across dish names, descriptions, ingredients, and category names."""
    table, restaurant, floor = get_table_by_token(token, db)

    if not q or len(q.strip()) < 1:
        return {"dishes": [], "total": 0, "query": q}

    search_term = q.strip().lower()

    # Get all published dishes
    query = get_published_dishes_query(db, restaurant.id)

    if diet:
        query = query.filter(Dish.dish_type == diet)

    query = apply_sorting(query, sort)
    all_dishes = query.all()

    # Search across name, description, ingredients
    results = []
    for d in all_dishes:
        name_match = search_term in d.name.lower()
        desc_match = search_term in (d.short_description or "").lower() or search_term in (d.full_description or "").lower()
        ing_match = any(search_term in ing.ingredient_name.lower() for ing in d.ingredients) if d.ingredients else False
        cat_match = search_term in (d.category.name.lower() if d.category else "")

        if name_match or desc_match or ing_match or cat_match:
            results.append(format_dish(d))

    return {"dishes": results, "total": len(results), "query": q}


@router.get("/{token}/specials")
def get_specials(token: str, db: Session = Depends(get_db)):
    """Get chef's specials for the restaurant."""
    table, restaurant, floor = get_table_by_token(token, db)

    dishes = get_published_dishes_query(db, restaurant.id).filter(
        Dish.chef_special == True
    ).order_by(Dish.display_priority.asc()).all()

    return {"dishes": [format_dish(d) for d in dishes], "total": len(dishes)}


@router.get("/{token}/best-sellers")
def get_best_sellers(token: str, db: Session = Depends(get_db)):
    """Get best-selling dishes for the restaurant."""
    table, restaurant, floor = get_table_by_token(token, db)

    dishes = get_published_dishes_query(db, restaurant.id).filter(
        Dish.best_seller == True
    ).order_by(Dish.display_priority.asc()).all()

    return {"dishes": [format_dish(d) for d in dishes], "total": len(dishes)}


@router.get("/{token}/recommendations")
def get_recommendations(token: str, db: Session = Depends(get_db)):
    """Get recommended and trending dishes."""
    table, restaurant, floor = get_table_by_token(token, db)

    dishes = get_published_dishes_query(db, restaurant.id).filter(
        or_(Dish.recommended == True, Dish.trending == True)
    ).order_by(Dish.display_priority.asc()).all()

    # If no explicitly flagged dishes, return top dishes by priority
    if not dishes:
        dishes = get_published_dishes_query(db, restaurant.id).order_by(
            Dish.best_seller.desc(), Dish.chef_special.desc(), Dish.display_priority.asc()
        ).limit(8).all()

    return {"dishes": [format_dish(d) for d in dishes], "total": len(dishes)}


# ─── Session & Analytics ──────────────────────────────────────

@router.post("/{token}/session")
def create_customer_session(token: str, req: SessionCreateRequest, db: Session = Depends(get_db)):
    """Create a lightweight anonymous customer session."""
    table, restaurant, floor = get_table_by_token(token, db)

    session = CustomerSession(
        restaurant_id=restaurant.id,
        table_id=table.id,
        guest_count=req.guest_count or 2,
        device_type=req.device_type
    )
    db.add(session)
    db.commit()
    db.refresh(session)

    return {
        "session_id": session.id,
        "restaurant_id": restaurant.id,
        "table_id": table.id,
        "guest_count": session.guest_count,
        "started_at": session.started_at.isoformat()
    }


@router.post("/{token}/analytics")
def log_analytics_event(token: str, req: AnalyticsEventRequest, db: Session = Depends(get_db)):
    """Log a QR analytics event (scan, menu view, AI use, etc.)."""
    table, restaurant, floor = get_table_by_token(token, db)

    event = QRAnalytics(
        restaurant_id=restaurant.id,
        table_id=table.id,
        qr_token=token,
        event_type=req.event_type,
        device_type=req.device_type
    )
    db.add(event)
    db.commit()

    return {"status": "logged", "event_type": req.event_type}


# ─── AI Food Assistant ────────────────────────────────────────

@router.post("/{token}/ai-assistant")
def ai_food_assistant(
    token: str,
    req: AIAssistantRequest,
    db: Session = Depends(get_db)
):
    table, restaurant, floor = get_table_by_token(token, db)
    currency = restaurant.currency or "₹"

    # Fetch all published dishes
    dishes = db.query(Dish).filter(
        Dish.restaurant_id == restaurant.id,
        Dish.is_active == True,
        Dish.status == "Published"
    ).all()

    combos = db.query(Combo).filter(
        Combo.restaurant_id == restaurant.id,
        Combo.is_active == True
    ).all()

    q = req.query.lower().strip()
    guests = req.guest_count or 2

    # Guardrails: Out of scope queries (medical, recipes, weather, politics, non-restaurant questions)
    out_of_scope_keywords = ["recipe", "how to cook", "medicine", "doctor", "health cure", "weather", "politics", "news"]
    if any(k in q for k in out_of_scope_keywords):
        return {
            "answer": "I'm sorry, I don't have that information. Please ask a restaurant staff member for assistance with recipe details or non-menu queries.",
            "recommended_dishes": [],
            "table_number": table.table_number,
            "guest_count": guests
        }

    recommended_dish_ids = []
    response_text = ""

    # Check for budget in query (e.g. ₹1500, 1500 budget, budget of 2000)
    budget_match = re.search(r'(?:₹|rs|budget|have)?\s*(\d{3,5})', q)
    user_budget = req.budget or (float(budget_match.group(1)) if budget_match else None)

    # 1. Budget Recommendation Calculation
    if user_budget:
        budget_items = []
        current_sum = 0.0

        # Pick a combo if it fits
        fitting_combos = [c for c in combos if c.price <= user_budget]
        if fitting_combos:
            best_combo = fitting_combos[0]
            current_sum += best_combo.price
            combo_dish_ids = [i.dish_id for i in best_combo.items if i.dish_id]
            recommended_dish_ids.extend(combo_dish_ids)
            
            response_text = (
                f"💰 **Custom Menu Recommendation for {currency}{user_budget:.0f} Budget ({guests} Guests)**:\n\n"
                f"• **{best_combo.name}** — {currency}{best_combo.price:.0f}\n"
                f"  _{best_combo.description}_\n\n"
                f"**Estimated Total**: {currency}{current_sum:.0f}\n"
                f"**Remaining Budget**: {currency}{(user_budget - current_sum):.0f}"
            )
        else:
            # Pick individual dishes: 1 Starter + 1 Main + 1 Drink
            starters = [d for d in dishes if "starter" in (d.category.name.lower() if d.category else "") or d.dish_type == "Veg"]
            mains = [d for d in dishes if "main" in (d.category.name.lower() if d.category else "") or d.price > 300]
            drinks = [d for d in dishes if "beverage" in (d.category.name.lower() if d.category else "") or "drink" in (d.category.name.lower() if d.category else "")]

            selected_dishes = []
            if starters: selected_dishes.append(starters[0])
            if mains: selected_dishes.append(mains[0])
            if drinks: selected_dishes.append(drinks[0])
            if not selected_dishes: selected_dishes = dishes[:3]

            items_breakdown = []
            for d in selected_dishes:
                if current_sum + d.price <= user_budget:
                    current_sum += d.price
                    recommended_dish_ids.append(d.id)
                    items_breakdown.append(f"• **{d.name}** ({d.dish_type}) — {currency}{d.price}")

            response_text = (
                f"💰 **Custom Menu Recommendation for {currency}{user_budget:.0f} Budget ({guests} Guests)**:\n\n"
                + "\n".join(items_breakdown) +
                f"\n\n**Estimated Total**: {currency}{current_sum:.0f}\n"
                f"**Remaining Balance**: {currency}{(user_budget - current_sum):.0f}"
            )

    # 2. Dining Modes (e.g. Quick Meal, Family Dinner, Couple's Dinner, Celebration)
    elif req.dining_mode or any(m in q for m in ["quick meal", "family dinner", "couple", "business lunch", "celebration", "kids", "healthy"]):
        mode = req.dining_mode or next((m for m in ["Quick Meal", "Family Dinner", "Couple's Dinner", "Business Lunch", "Celebration", "Kids Friendly", "Healthy Choice"] if m.lower() in q), "Family Dinner")

        if mode == "Quick Meal":
            quick_dishes = [d for d in dishes if d.portion_size == "Single" or "snack" in (d.short_description or "").lower()][:3]
            if not quick_dishes: quick_dishes = dishes[:3]
            recommended_dish_ids = [d.id for d in quick_dishes]
            response_text = (
                f"⚡ **Quick Meal Selection** (Fast Preparation):\n\n" +
                "\n".join([f"• **{d.name}** — {currency}{d.price}" for d in quick_dishes]) +
                "\n\nFreshly prepared for quick dining!"
            )
        elif mode == "Couple's Dinner":
            couple_dishes = [d for d in dishes if d.chef_special or d.best_seller][:3]
            recommended_dish_ids = [d.id for d in couple_dishes]
            response_text = (
                f"💑 **Couple's Romantic Dining Menu**:\n\n" +
                "\n".join([f"• **{d.name}** — {currency}{d.price}" for d in couple_dishes]) +
                "\n\nPerfectly paired sharing portions for 2 guests."
            )
        elif mode == "Healthy Choice":
            healthy_dishes = [d for d in dishes if d.dish_type in ["Veg", "Vegan"] or (d.nutrition and d.nutrition.calories and d.nutrition.calories < 350)][:3]
            recommended_dish_ids = [d.id for d in healthy_dishes]
            response_text = (
                f"🥗 **Healthy & Wholesome Selection**:\n\n" +
                "\n".join([f"• **{d.name}** ({d.dish_type}) — {currency}{d.price}" for d in healthy_dishes]) +
                "\n\nNutritious, fresh ingredients cooked with light spices."
            )
        else:
            group_dishes = [d for d in dishes if d.chef_special or d.best_seller or "Full" in (d.portion_size or "")][:4]
            recommended_dish_ids = [d.id for d in group_dishes]
            response_text = (
                f"👨‍👩‍👧‍👦 **{mode} Curated Feast**:\n\n" +
                "\n".join([f"• **{d.name}** — {currency}{d.price}" for d in group_dishes]) +
                f"\n\nBalanced multi-course meal designed for group dining!"
            )

    # 3. Specific dish enquiry or comparison
    else:
        matched_dish = None
        for d in dishes:
            d_name_lower = d.name.lower()
            if d_name_lower in q or q in d_name_lower:
                matched_dish = d
                break
            words = [w for w in d_name_lower.split() if len(w) > 3]
            if any(w in q for w in words):
                matched_dish = d
                break

        if matched_dish:
            recommended_dish_ids.append(matched_dish.id)
            ing_list = ", ".join([i.ingredient_name for i in matched_dish.ingredients]) if matched_dish.ingredients else "fresh ingredients"
            allergens_str = ", ".join(matched_dish.nutrition.allergens) if (matched_dish.nutrition and matched_dish.nutrition.allergens) else "None reported"

            response_text = (
                f"✨ **{matched_dish.name}** ({matched_dish.dish_type})\n\n"
                f"• **Price**: {currency}{matched_dish.price}\n"
                f"• **Spice Level**: {matched_dish.spice_level}\n"
                f"• **Portion & Suitable for**: {matched_dish.portion_size} ({matched_dish.serves})\n"
                f"• **Key Ingredients**: {ing_list}\n"
                f"• **Allergens**: {allergens_str}\n\n"
                f"_{matched_dish.full_description or matched_dish.short_description or 'Prepared fresh in our kitchen.'}_"
            )
            if matched_dish.pairings:
                pair_ids = [p.recommended_dish_id for p in matched_dish.pairings]
                recommended_dish_ids.extend(pair_ids)
                pair_dishes = [d.name for d in dishes if d.id in pair_ids]
                if pair_dishes:
                    response_text += f"\n\n🔥 **Recommended Pairings**: Goes great with {', '.join(pair_dishes)}!"
        
        # General group / tag fallback
        elif any(term in q for term in ["people", "guests", "group", "family", "order for", "recommend", "suggest", "famous", "best"]):
            top_dishes = [d for d in dishes if d.chef_special or d.best_seller][:4]
            if not top_dishes: top_dishes = dishes[:4]
            recommended_dish_ids = [d.id for d in top_dishes]
            response_text = (
                f"🍽️ **Recommended Selection for {guests} Guests**:\n\n" +
                "\n".join([f"• **{d.name}** ({currency}{d.price})" for d in top_dishes]) +
                f"\n\nThese signature items provide ideal portion sizes for {guests} diners."
            )
        else:
            top_dishes = [d for d in dishes if d.chef_special or d.best_seller][:4]
            if not top_dishes: top_dishes = dishes[:4]
            recommended_dish_ids = [d.id for d in top_dishes]
            response_text = (
                f"👋 I'm your AI Food Assistant for **{restaurant.restaurant_name}**!\n\n"
                f"Here are our most popular signature creations loved by diners at Table {table.table_number}:\n\n"
                + "\n".join([f"• **{d.name}** ({currency}{d.price}) - {d.short_description or 'Customer favorite'}" for d in top_dishes]) +
                f"\n\nFeel free to ask about ingredients, spice levels, dining modes, or budget recommendations!"
            )

    rec_dishes = [format_dish(d) for d in dishes if d.id in recommended_dish_ids]

    return {
        "answer": response_text,
        "recommended_dishes": rec_dishes,
        "table_number": table.table_number,
        "guest_count": guests
    }
