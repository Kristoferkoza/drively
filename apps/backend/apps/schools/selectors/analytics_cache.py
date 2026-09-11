"""The analytics panel stops recomputing on every visit.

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

from ..models.choices import SchoolStaffDataScope

CACHE_TTL_SECONDS = 300
VERSION_TTL_SECONDS = 7 * 24 * 60 * 60

VERSION_KEY_TEMPLATE = "schools:analytics:version:{school_id}"
PAYLOAD_KEY_TEMPLATE = "schools:analytics:{school_id}:{reach}:{money}:{day}:v{version}"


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


def reach_token(membership) -> str:
    """Which reach a payload was built for, as part of the key.

    The capability is in the key because the money block depends on it. The
    reach belongs there for the same reason and it is the sharper of the two: a
    member scoped to one branch and a member scoped to another hold the same
    capability and must not be served each other's numbers.

    School-wide readers share one entry, which is the common case and the one
    worth caching. Anything narrower is keyed by the membership itself, because
    the branches it reaches are its own and no two narrowed members are
    interchangeable.
    """
    if membership.data_scope == SchoolStaffDataScope.SCHOOL:
        return "school"
    # The scope and the branches, not just the membership: a member downgraded
    # from branches to their own rows, or one whose branch was taken away, keeps
    # the same primary key and would be served their former, wider numbers for
    # the rest of the window. The version stamp does not cover it either, since
    # it is bumped by the rows the numbers are made of and not by who may read
    # them.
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
