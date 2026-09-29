"""The analytics panel stops recomputing on every visit.

It buys about 20 ms and a dozen queries today, so correctness is the whole game: the reader's capability is part of the key rather than a check afterwards (otherwise the cache leaks the money block), invalidation is a `post_save`/`post_delete` signal rather than a convention, and the TTL is only a backstop for a write path nobody wired up.
"""

from typing import cast

from django.core.cache import cache

from ..models.choices import SchoolStaffDataScope

CACHE_TTL_SECONDS = 300
VERSION_TTL_SECONDS = 7 * 24 * 60 * 60

VERSION_KEY_TEMPLATE = "schools:analytics:version:{school_id}"
PAYLOAD_KEY_TEMPLATE = "schools:analytics:{school_id}:{reach}:{money}:{day}:v{version}"


def version_key(school_id: int) -> str:
    return VERSION_KEY_TEMPLATE.format(school_id=school_id)


def get_analytics_version(school_id: int) -> int:
    """The stamp every cached payload for this school is keyed by."""

    return cast(int, cache.get_or_set(version_key(school_id), 1, VERSION_TTL_SECONDS))


def bump_analytics_version(school_id: int) -> int:
    """Retire every cached payload for one school, without touching the others.

    A bumped number rather than deleted keys, because the key also carries the reader's capability and the day, and enumerating those means keeping a list that can drift.
    """

    try:
        return cache.incr(version_key(school_id))
    except ValueError:
        # No stamp yet - nothing of this school's is cached, and the next reader
        # will set it. Returning the fresh value keeps the caller honest.
        cache.set(version_key(school_id), 2, VERSION_TTL_SECONDS)
        return 2


def reach_token(membership) -> str:
    """Which reach a payload was built for, as part of the key.

    Two members of different branches hold the same capability and must not share an entry, so school-wide readers share one and anything narrower is keyed by the membership itself.
    """
    if membership.data_scope == SchoolStaffDataScope.SCHOOL:
        return "school"
    # The scope and the branches, not just the membership: a downgraded member
    # keeps their primary key and would be served their former, wider numbers,
    # and the version stamp is bumped by rows rather than by who may read them.
    branches = ",".join(
        str(branch_id) for branch_id in sorted(membership.branches.values_list("id", flat=True))
    )
    return f"m{membership.pk}:{membership.data_scope}:{branches}"


def payload_cache_key(*, school_id: int, reach: str, show_money: bool, day, version: int) -> str:
    return PAYLOAD_KEY_TEMPLATE.format(
        school_id=school_id,
        reach=reach,
        money="money" if show_money else "nomoney",
        day=day.isoformat(),
        version=version,
    )


def get_cached_analytics(*, school_id: int, reach: str, show_money: bool, day):
    version = get_analytics_version(school_id)
    key = payload_cache_key(
        school_id=school_id,
        reach=reach,
        show_money=show_money,
        day=day,
        version=version,
    )
    return key, cache.get(key)


def set_cached_analytics(key: str, payload: dict) -> None:
    cache.set(key, payload, CACHE_TTL_SECONDS)
