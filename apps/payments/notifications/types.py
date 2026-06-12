from typing import Protocol


class SupportsNotificationMetadata(Protocol):
    metadata: dict | None

    def save(self, *args, **kwargs) -> None: ...
