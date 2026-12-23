import os
import uuid
from abc import ABC, abstractmethod

from fastapi import UploadFile

from app.config import get_settings

settings = get_settings()


class StorageBackend(ABC):
    @abstractmethod
    async def upload(self, file: UploadFile, folder: str) -> str:
        pass

    @abstractmethod
    async def delete(self, file_path: str) -> bool:
        pass


class LocalStorage(StorageBackend):
    def __init__(self, base_dir: str = settings.UPLOAD_DIR):
        self.base_dir = base_dir
        os.makedirs(base_dir, exist_ok=True)

    async def upload(self, file: UploadFile, folder: str = "logos") -> str:
        upload_dir = os.path.join(self.base_dir, folder)
        os.makedirs(upload_dir, exist_ok=True)

        ext = os.path.splitext(file.filename or "file.png")[1]
        filename = f"{uuid.uuid4()}{ext}"
        file_path = os.path.join(upload_dir, filename)

        content = await file.read()
        with open(file_path, "wb") as f:
            f.write(content)

        return f"/{self.base_dir}/{folder}/{filename}"

    async def delete(self, file_path: str) -> bool:
        full_path = file_path.lstrip("/")
        if os.path.exists(full_path):
            os.remove(full_path)
            return True
        return False


def get_storage() -> StorageBackend:
    return LocalStorage()
