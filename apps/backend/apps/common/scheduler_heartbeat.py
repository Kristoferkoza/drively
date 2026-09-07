"""L26-RUN-02: proof that the ticker is still ticking.

A scheduler that dies takes its container with it and `restart` handles that.
The failure this guards is quieter: the process is alive, the container looks
fine, and the loop has stopped going round. Nothing in `podman ps` says so, and
the first symptom is a checkout that never expires.

So the ticker leaves a mark after every pass and the container's healthcheck
reads its age. Two design choices are deliberate:

- **a file, not a database row.** A health signal that needs the database
  reports a database outage as a sick scheduler, which sends whoever is on call
  to the wrong service. The file also survives a database that is merely slow.
- **written after the tick, not before.** A mark written on entry would stay
  fresh through a pass that hangs forever, which is precisely the case this
  exists to catch.
"""

import os
import time
from pathlib import Path

from django.conf import settings

from apps.common.brand import BRAND_SLUG

DEFAULT_HEARTBEAT_PATH = f"/tmp/{BRAND_SLUG}-scheduler-heartbeat"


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
        return max(0.0, time.time() - os.stat(target).st_mtime)
    except OSError:
        return None


def heartbeat_is_fresh(*, max_age_seconds: float, path: Path | None = None) -> bool:
    age = heartbeat_age_seconds(path=path)
    return age is not None and age <= max_age_seconds
