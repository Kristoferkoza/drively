"""L26-AN-09 slice 1/2: the analytics panel stops recomputing on every visit.

**What the measurement said first**, because the spec asks for that order and
the answer changes what this module is for. On the demo seed the endpoint runs
14 queries in about 22 ms warm; the 6.9 seconds of a first call is process
warm-up, not the endpoint. So this is not a rescue. It removes ~20 ms and a
dozen queries per visit, and its real value is at the sizes the seed does not
reach yet.

That makes correctness the whole game: a cache that saves 20 ms and shows a
stale number, or the wrong reader's numbers, is a bad trade in both directions.
Three rules follow.

**The permission is part of the key.** The payload carries a money block only
for a reader with `finances:view`. Keyed by school alone, the first finance
reader would fill the cache and the next instructor would be served their
figures. That is not a stale-data bug, it is an authorization leak through a
cache, so the capability is in the key rather than checked afterwards.

**Invalidation is a signal, not a convention.** The version stamp is bumped by
`post_save`/`post_delete` on the models the numbers are made of. A convention
("remember to invalidate") is kept until the first new call site, and the
failure it produces is a panel confidently showing last week.

**The TTL is a backstop, not the mechanism.** If a write path is ever missed,
the window is minutes rather than forever.
"""

from django.core.cache import cache

CACHE_TTL_SECONDS = 300
VERSION_TTL_SECONDS = 7 * 24 * 60 * 60

VERSION_KEY_TEMPLATE = "schools:analytics:version:{school_id}"
PAYLOAD_KEY_TEMPLATE = "schools:analytics:{school_id}:{money}:{day}:v{version}"


def version_key(school_id: int) -> str:
    return VERSION_KEY_TEMPLATE.format(school_id=school_id)


def get_analytics_version(school_id: int) -> int:
    """The stamp every cached payload for this school is keyed by."""

    return cache.get_or_set(version_key(school_id), 1, VERSION_TTL_SECONDS)


def bump_analytics_version(school_id: int) -> int:
    """Retire every cached payload for one school, without touching the others.

    Bumping a number is used rather than deleting keys because the payload key
    also carries the reader's capability and the day: enumerating those to
    delete them means keeping a list of what was cached, which is one more thing
    that can drift from the truth.
    """

    try:
        return cache.incr(version_key(school_id))
    except ValueError:
        # No stamp yet - nothing of this school's is cached, and the next reader
        # will set it. Returning the fresh value keeps the caller honest.
        cache.set(version_key(school_id), 2, VERSION_TTL_SECONDS)
        return 2


def payload_cache_key(*, school_id: int, show_money: bool, day, version: int) -> str:
    return PAYLOAD_KEY_TEMPLATE.format(
        school_id=school_id,
        money="money" if show_money else "nomoney",
        day=day.isoformat(),
        version=version,
    )


def get_cached_analytics(*, school_id: int, show_money: bool, day):
    version = get_analytics_version(school_id)
    key = payload_cache_key(
        school_id=school_id,
        show_money=show_money,
        day=day,
        version=version,
    )
    return key, cache.get(key)


def set_cached_analytics(key: str, payload: dict) -> None:
    cache.set(key, payload, CACHE_TTL_SECONDS)
