import logging
from typing import Optional
from fastapi import APIRouter, WebSocket, WebSocketDisconnect, Query, Depends, status
from jose import jwt, JWTError
from sqlalchemy.orm import Session

from app.config import get_settings
from app.database import get_db
from app.models.user import User
from app.services.websocket_service import ws_manager

logger = logging.getLogger("websocket_router")
settings = get_settings()

router = APIRouter(tags=["WebSocket Real-Time Feed"])


@router.websocket("/ws/restaurant/{restaurant_id}/kitchen")
async def kitchen_websocket_endpoint(
    websocket: WebSocket,
    restaurant_id: str,
    token: Optional[str] = Query(None)
):
    # Verify token if provided
    user_id = None
    if token:
        try:
            payload = jwt.decode(token, settings.SECRET_KEY, algorithms=[settings.ALGORITHM])
            user_id = payload.get("sub")
        except JWTError:
            logger.warning("Invalid WebSocket connection token attempt.")

    await ws_manager.connect(websocket, restaurant_id)
    try:
        # Keep connection open and send ping/pong heartbeats
        while True:
            data = await websocket.receive_text()
            # Respond to client ping
            if data == "ping":
                await websocket.send_text('{"event":"pong"}')
    except WebSocketDisconnect:
        ws_manager.disconnect(websocket, restaurant_id)
    except Exception as e:
        logger.error(f"WebSocket error: {e}")
        ws_manager.disconnect(websocket, restaurant_id)
