"""Presentation profiles: one file per school shown in a live demo.

A profile is the school's identity and nothing else, the scenario being shared and reading whatever the profile hands it, so preparing another demo is a new file rather than an edit in the seed; every person in one is invented, and the only real data a profile carries is what the school itself publishes.
"""

from django.core.management.base import CommandError

from .autowera import AUTOWERA_PRESENTATION
from .latarnia import LATARNIA_PRESENTATION
from .horyzont import HORYZONT_PRESENTATION

# Keyed by what `seed_demo_data --presentation <key>` accepts.
PRESENTATION_PROFILES = {
    profile["key"]: profile
    for profile in (
        AUTOWERA_PRESENTATION,
        LATARNIA_PRESENTATION,
        HORYZONT_PRESENTATION,
    )
}

DEFAULT_PRESENTATION_PROFILE = AUTOWERA_PRESENTATION

# The schools a live profile brings that the public dataset does not. Read by the
# offers seed so its reset does not sweep them as leftovers of an older run.
PRESENTATION_ONLY_SCHOOLS = [
    profile["school"] for profile in PRESENTATION_PROFILES.values() if profile["live"]
]


def get_presentation_profile(key: str) -> dict:
    try:
        return PRESENTATION_PROFILES[key]
    except KeyError as exc:
        raise CommandError(
            f"Unknown presentation profile '{key}'. "
            f"Available: {', '.join(sorted(PRESENTATION_PROFILES))}."
        ) from exc


__all__ = [
    "DEFAULT_PRESENTATION_PROFILE",
    "PRESENTATION_ONLY_SCHOOLS",
    "PRESENTATION_PROFILES",
    "get_presentation_profile",
]
