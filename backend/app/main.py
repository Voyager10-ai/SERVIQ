from contextlib import asynccontextmanager

from fastapi import FastAPI
from fastapi.middleware.cors import CORSMiddleware
from fastapi.staticfiles import StaticFiles

from app.config import get_settings
from app.database import engine, Base
from app.models import User, Restaurant, Category, Dish, DishImage, DishIngredient, Nutrition, DishPairing, Combo, ComboItem, KitchenStation, AuditLog, CustomerSession, QRAnalytics, Bill, BillItem, TaxSetting, Payment
from app.routers import auth, restaurant, floor, table, category, dish, combo, public_menu, menu, categories, dishes, reviews, ai, orders, waiter, kitchen, websocket, notifications, table_sessions, manager_ops, integrations, billing, payments

from sync_schema import sync_schema

settings = get_settings()


@asynccontextmanager
async def lifespan(app: FastAPI):
    Base.metadata.create_all(bind=engine)
    try:
        sync_schema()
    except Exception as e:
        print("Schema sync exception:", e)
    yield


app = FastAPI(
    title="ServIQ API",
    description="AI-powered Restaurant Operating System",
    version="1.0.0",
    lifespan=lifespan,
)

app.add_middleware(
    CORSMiddleware,
    allow_origins=settings.cors_origins_list,
    allow_credentials=True,
    allow_methods=["*"],
    allow_headers=["*"],
)

from fastapi.responses import FileResponse
import os

app.mount("/uploads", StaticFiles(directory=settings.UPLOAD_DIR), name="uploads")

@app.get("/uploads/receipts/{filename}")
def get_receipt_pdf(filename: str):
    file_path = os.path.join(os.path.dirname(__file__), "..", "uploads", "receipts", filename)
    if not os.path.exists(file_path):
        file_path = os.path.join("uploads", "receipts", filename)
    if not os.path.exists(file_path):
        from fastapi import HTTPException
        raise HTTPException(status_code=404, detail="PDF bill document not found.")
    return FileResponse(
        file_path,
        media_type="application/pdf",
        headers={"Content-Disposition": f"inline; filename={filename}"}
    )

app.include_router(auth.router, prefix="/api")
app.include_router(restaurant.router, prefix="/api")
app.include_router(floor.router, prefix="/api")
app.include_router(table.router, prefix="/api")
app.include_router(category.router, prefix="/api")
app.include_router(dish.router, prefix="/api")
app.include_router(combo.router, prefix="/api")
app.include_router(public_menu.router, prefix="/api")
app.include_router(menu.router, prefix="/api")
app.include_router(categories.router, prefix="/api")
app.include_router(dishes.router, prefix="/api")
app.include_router(reviews.router, prefix="/api")
app.include_router(ai.router, prefix="/api")
app.include_router(orders.router, prefix="/api")
app.include_router(waiter.router, prefix="/api")
app.include_router(kitchen.router, prefix="/api")
app.include_router(notifications.router, prefix="/api")
app.include_router(table_sessions.router, prefix="/api")
app.include_router(manager_ops.router, prefix="/api")
app.include_router(integrations.router, prefix="/api")
app.include_router(billing.router, prefix="/api")
app.include_router(payments.router, prefix="/api")
app.include_router(websocket.router)


@app.get("/api/health")
def health_check():
    return {"status": "healthy", "service": "ServIQ API"}
