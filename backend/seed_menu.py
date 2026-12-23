import sys, os
from sqlalchemy.orm import Session
from app.database import engine, SessionLocal, Base
from app.models.user import User
from app.models.restaurant import Restaurant
from app.models.category import Category
from app.models.dish import Dish
from app.models.dish_submodels import DishIngredient, Nutrition
from app.models.combo import Combo, ComboItem

def seed():
    Base.metadata.create_all(bind=engine)
    db: Session = SessionLocal()
    try:
        restaurants = db.query(Restaurant).all()
        if not restaurants:
            print("No restaurant found to seed menu.")
            return

        for restaurant in restaurants:
            print(f"Seeding Menu for Restaurant: {restaurant.restaurant_name} ({restaurant.id})")

            # Delete old categories and dishes to cleanly seed
            db.query(ComboItem).filter(ComboItem.combo_id.in_([c.id for c in restaurant.combos])).delete(synchronize_session=False)
            db.query(Combo).filter(Combo.restaurant_id == restaurant.id).delete(synchronize_session=False)
            db.query(Nutrition).filter(Nutrition.dish_id.in_([d.id for d in restaurant.dishes])).delete(synchronize_session=False)
            db.query(DishIngredient).filter(DishIngredient.dish_id.in_([d.id for d in restaurant.dishes])).delete(synchronize_session=False)
            db.query(Dish).filter(Dish.restaurant_id == restaurant.id).delete(synchronize_session=False)
            db.query(Category).filter(Category.restaurant_id == restaurant.id).delete(synchronize_session=False)
            db.commit()

            # 1. Categories
            cat_starters = Category(restaurant_id=restaurant.id, name="Starters & Appetizers", description="Crispy bites, tandoori starters & quick snacks", display_order=1)
            cat_main = Category(restaurant_id=restaurant.id, name="North Indian Main Course", description="Rich curries, paneer specials & fresh naan breads", display_order=2)
            cat_pizzas = Category(restaurant_id=restaurant.id, name="Artisanal Pizzas", description="Wood-fired stone baked pizzas", display_order=3)
            cat_drinks = Category(restaurant_id=restaurant.id, name="Beverages & Shakes", description="Refreshing coolers, lassis & thick shakes", display_order=4)

            db.add_all([cat_starters, cat_main, cat_pizzas, cat_drinks])
            db.commit()

            # 2. Dishes with real uploaded video clips
            d1 = Dish(
                restaurant_id=restaurant.id,
                category_id=cat_starters.id,
                name="Paneer Tikka Angara",
                short_description="Smoky charred cottage cheese cubes with spicy mint chutney",
                full_description="Fresh cottage cheese marinated in hung curd, Kashmiri red chillies, mustard oil and aromatic spices, roasted in traditional clay tandoor.",
                price=320.0,
                discount_price=280.0,
                image="/dishes/Grill Chicken.mp4",
                dish_type="Veg",
                spice_level="Hot",
                portion_size="Full",
                serves="2 People",
                availability="Available",
                chef_special=True,
                best_seller=True,
                trending=True
            )

            d2 = Dish(
                restaurant_id=restaurant.id,
                category_id=cat_starters.id,
                name="Artisanal Cold Brew Coffee",
                short_description="Slow-steeped dark roast coffee over crystal ice",
                price=240.0,
                image="/dishes/coffee.mp4",
                dish_type="Veg",
                spice_level="Mild",
                portion_size="Single",
                serves="1 Person",
                availability="Available"
            )

            d3 = Dish(
                restaurant_id=restaurant.id,
                category_id=cat_main.id,
                name="Paneer Butter Masala",
                short_description="Rich tomato cashew gravy with velvety cottage cheese",
                full_description="Soft paneer cubes simmered in a luscious tomato, butter and cashew cream gravy garnished with fresh kasuri methi.",
                price=360.0,
                discount_price=330.0,
                image="/dishes/Panner Butter Masala.mp4",
                dish_type="Veg",
                spice_level="Medium",
                portion_size="Full",
                serves="2 People",
                availability="Available",
                best_seller=True
            )

            d4 = Dish(
                restaurant_id=restaurant.id,
                category_id=cat_main.id,
                name="Butter Chicken Murgh Khas",
                short_description="Tender tandoori chicken cooked in rich buttery tomato gravy",
                price=420.0,
                image="/dishes/Butter chicken.mp4",
                dish_type="Non Veg",
                spice_level="Medium",
                portion_size="Full",
                serves="2 People",
                availability="Available",
                chef_special=True
            )

            d5 = Dish(
                restaurant_id=restaurant.id,
                category_id=cat_pizzas.id,
                name="Wood-Fired Artisanal Pizza",
                short_description="Fresh mozzarella, bell peppers, olives & rich basil tomato sauce",
                price=490.0,
                image="/dishes/Pizza.mp4",
                dish_type="Veg",
                spice_level="Mild",
                portion_size="Full",
                serves="2 People",
                availability="Available",
                trending=True
            )

            d6 = Dish(
                restaurant_id=restaurant.id,
                category_id=cat_drinks.id,
                name="Mango Lassi Supreme",
                short_description="Creamy thick yogurt smoothie infused with Alphonso mango pulp",
                price=150.0,
                image="/dishes/Mango Lassi.mp4",
                dish_type="Veg",
                spice_level="Mild",
                portion_size="Single",
                serves="1 Person",
                availability="Available",
                best_seller=True
            )

            db.add_all([d1, d2, d3, d4, d5, d6])
            db.commit()

            # 3. Ingredients & Nutrition for Paneer Butter Masala
            db.add_all([
                DishIngredient(dish_id=d3.id, ingredient_name="Cottage Cheese (Paneer)", quantity="250g"),
                DishIngredient(dish_id=d3.id, ingredient_name="Fresh Tomatoes", quantity="300g"),
                DishIngredient(dish_id=d3.id, ingredient_name="Butter & Cream", quantity="50g"),
                DishIngredient(dish_id=d3.id, ingredient_name="Cashew Paste", quantity="30g"),
                Nutrition(dish_id=d3.id, calories=420.0, protein=18.5, carbs=22.0, fat=28.0, allergens=["Milk", "Tree Nuts"])
            ])

            # 4. Combo Package
            combo = Combo(
                restaurant_id=restaurant.id,
                name="Royal Punjabi Feast Combo",
                description="Paneer Butter Masala + 2 Butter Naan + Mango Lassi",
                price=599.0,
                image="/dishes/Panner Butter Masala.mp4"
            )
            db.add(combo)
            db.commit()

            db.add_all([
                ComboItem(combo_id=combo.id, dish_id=d3.id, quantity=1),
                ComboItem(combo_id=combo.id, dish_id=d6.id, quantity=1),
            ])
            db.commit()

        print("Sample dish videos successfully seeded into PostgreSQL!")


    finally:
        db.close()

if __name__ == "__main__":
    seed()
