import json
import logging
from typing import Dict, List
from fastapi import WebSocket

logger = logging.getLogger("websocket_manager")


class ConnectionManager:
    def __init__(self):
        # Maps restaurant_id to list of active WebSockets
        self.active_connections: Dict[str, List[WebSocket]] = {}

    async def connect(self, websocket: WebSocket, restaurant_id: str):
        await websocket.accept()
        if restaurant_id not in self.active_connections:
            self.active_connections[restaurant_id] = []
        self.active_connections[restaurant_id].append(websocket)
        logger.info(f"WebSocket client connected to restaurant {restaurant_id}. Active: {len(self.active_connections[restaurant_id])}")

    def disconnect(self, websocket: WebSocket, restaurant_id: str):
        if restaurant_id in self.active_connections:
            if websocket in self.active_connections[restaurant_id]:
                self.active_connections[restaurant_id].remove(websocket)
            if not self.active_connections[restaurant_id]:
                del self.active_connections[restaurant_id]
        logger.info(f"WebSocket client disconnected from restaurant {restaurant_id}")

    async def broadcast_to_restaurant(self, restaurant_id: str, event_type: str, data: dict):
        if restaurant_id not in self.active_connections:
            return

        payload = {
            "event": event_type,
            "data": data
        }
        json_payload = json.dumps(payload, default=str)

        disconnected = []
        for connection in self.active_connections[restaurant_id]:
            try:
                await connection.send_text(json_payload)
            except Exception as e:
                logger.error(f"Error sending WebSocket message: {e}")
                disconnected.append(connection)

        for dead_conn in disconnected:
            self.disconnect(dead_conn, restaurant_id)


# Singleton instance
ws_manager = ConnectionManager()
