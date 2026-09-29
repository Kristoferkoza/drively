"""Proof that the ticker is still ticking.

The failure this guards is the quiet one, a live process whose loop has stopped, whose first symptom is a checkout that never expires; a file rather than a database row, so an outage does not report a sick scheduler, and written after the tick, a mark written on entry staying fresh through a pass that hangs.
"""

import time
from pathlib import Path

from django.conf import settings

from apps.common.brand import BRAND_SLUG

# A container-local marker file whose age is all it carries.
DEFAULT_HEARTBEAT_PATH = f"/tmp/{BRAND_SLUG}-scheduler-heartbeat"  # noqa: S108


def heartbeat_path() -> Path:
    configured = getattr(settings, "SCHEDULER_HEARTBEAT_PATH", "") or DEFAULT_HEARTBEAT_PATH
    return Path(configured)


def write_heartbeat(*, path: Path | None = None) -> Path:
    target = path or heartbeat_path()
    target.parent.mkdir(parents=True, exist_ok=True)
    # The content is for a human reading it over a shell; the healthcheck only
    # ever looks at the modification time.
    target.write_text(f"{time.time():.0f}\n", encoding="utf-8")
    return target


def heartbeat_age_seconds(*, path: Path | None = None) -> float | None:
    """Seconds since the last completed tick, or None when there has never been one."""

    target = path or heartbeat_path()
    try:
        return max(0.0, time.time() - target.stat().st_mtime)
    except OSError:
        return None


def heartbeat_is_fresh(*, max_age_seconds: float, path: Path | None = None) -> bool:
    age = heartbeat_age_seconds(path=path)
    return age is not None and age <= max_age_seconds
