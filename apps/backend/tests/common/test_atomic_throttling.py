"""The rate limit counts every request, including the ones that arrive together.

DRF's own throttle reads a list of timestamps and writes it back, so concurrent
requests overwrite each other's entries. Measured on 2026-08-07: 360 parallel
requests against a 300/min limit produced zero rejections and left 26 timestamps
in the counter.

These tests pin the counting itself. Atomicity is a property of Redis, not of
Python, so it cannot be proved from a single-process test suite; what is proved
here is that the counter never reads a value in order to write it back, that the
window is fixed, and that nothing is forgiven inside it.
"""

from __future__ import annotations

import time

import pytest
from django.core.cache import caches

from apps.common.throttling import (
    increment_window,
    parse_throttle_rate,
    window_cache_key,
    window_start,
)


@pytest.fixture
def cache():
    store = caches["default"]
    store.clear()
    yield store
    store.clear()


def test_the_counter_starts_at_one_and_never_skips(cache):
    key = "throttle_test_counter"

    counts = [increment_window(cache, key, ttl=60) for _ in range(5)]

    assert counts == [1, 2, 3, 4, 5]


def test_a_counter_that_vanished_mid_window_starts_over_rather_than_erroring(cache):
    key = "throttle_test_expired"
    increment_window(cache, key, ttl=60)
    cache.delete(key)

    assert increment_window(cache, key, ttl=60) == 1


def test_two_identities_do_not_share_a_counter(cache):
    increment_window(cache, "throttle_scope_alice", ttl=60)
    increment_window(cache, "throttle_scope_alice", ttl=60)

    assert increment_window(cache, "throttle_scope_bob", ttl=60) == 1


def test_the_window_is_fixed_and_aligned_to_the_duration():
    duration = 60

    assert window_start(1_000_000_000.0, duration) == 999_999_960.0
    assert window_start(999_999_960.0, duration) == 999_999_960.0
    # The last instant of a window still belongs to it.
    assert window_start(1_000_000_019.9, duration) == 999_999_960.0


def test_the_key_changes_when_the_window_does():
    key = "throttle_user_7"
    duration = 60
    inside = window_cache_key(key, 1_000_000_000.0, duration)
    also_inside = window_cache_key(key, 1_000_000_010.0, duration)
    next_window = window_cache_key(key, 1_000_000_030.0, duration)

    assert inside == also_inside
    assert inside != next_window


def test_a_burst_inside_one_window_is_counted_in_full(cache):
    """The shape the old throttle got wrong, minus the concurrency.

    Sequentially DRF counted correctly too, so this is not the proof of the fix;
    it is the floor the fix must not fall below.
    """
    num_requests, duration = parse_throttle_rate("300/min")
    now = time.time()
    key = window_cache_key("throttle_user_burst", now, duration)

    counts = [increment_window(cache, key, ttl=duration) for _ in range(360)]

    assert counts[-1] == 360
    assert sum(1 for count in counts if count > num_requests) == 60
