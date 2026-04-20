"""Mock R2 Client - in-memory storage for development."""

from typing import ClassVar


class MockR2Client:
    _storage: ClassVar[dict[str, bytes]] = {}

    async def upload_file(self, key: str, data: bytes, content_type: str) -> str:
        MockR2Client._storage[key] = data
        return f"https://mock-r2.local/{key}"

    async def get_signed_url(self, key: str, expires_in: int = 3600) -> str:
        return f"https://mock-r2.local/{key}?expires={expires_in}"

    async def delete_file(self, key: str) -> bool:
        if key in MockR2Client._storage:
            del MockR2Client._storage[key]
            return True
        return False
