"""Presentation profiles: one file per school shown in a live demo.

A profile is the school's *identity* and nothing else: the name and address, the
branches, the categories it sells and for how much, the fleet, and the people on
its staff. The scenario (learners at their stages, lessons around today, cards
waiting for a signature, instalments, theory access, office tasks) is shared and
reads whatever the profile hands it, so preparing a demo for another school is a
new file here rather than an edit in the seed.

Every person in a profile is invented. A real school's staff must never be typed
into a seed, and the public data a profile may carry is what the school itself
publishes: name, address, categories, prices.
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

# The schools a profile brings that the public dataset does not. Read by the
# offers seed so its reset does not sweep them as leftovers of an older run.
PRESENTATION_ONLY_SCHOOLS = [
    LATARNIA_PRESENTATION["school"],
    HORYZONT_PRESENTATION["school"],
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
