import uuid

from django.utils import timezone


def build_provider_reference() -> str:
    now = timezone.now().strftime("%Y%m%d%H%M%S")
    suffix = uuid.uuid4().hex[:8].upper()
    return f"DEMO-{now}-{suffix}"
