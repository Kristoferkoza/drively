"""The local stack runs its rate limits scaled up, and only the counts move.

QA-16: a browser suite run several times a day spent the production budgets of
`guest_exam_create` (5/day) and `school_student_invitation` (10/hour), and every
later run failed on 429 for reasons that were not the product's. The multiplier
is what `docker-compose.yml` sets for the development stack; production leaves
it at 1, which this file also pins by asserting the identity case.
"""

from __future__ import annotations

import pytest
from django.conf import settings
from django.core.exceptions import ImproperlyConfigured

from config.throttle_scaling import scale_throttle_rates

RATES = {
    "login": "10/min",
    "guest_exam_create": "5/day",
    "profile_avatar_upload": "5/24h",
    "public_discovery": "1200/hour",
}


def test_scales_the_count_and_keeps_every_period_string():
    assert scale_throttle_rates(RATES, 100) == {
        "login": "1000/min",
        "guest_exam_create": "500/day",
        "profile_avatar_upload": "500/24h",
        "public_discovery": "120000/hour",
    }


def test_a_multiplier_of_one_changes_nothing():
    assert scale_throttle_rates(RATES, 1) == RATES


@pytest.mark.parametrize("multiplier", [0, -1, 2.5, "100"])
def test_refuses_anything_but_a_whole_number_of_at_least_one(multiplier):
    with pytest.raises(ImproperlyConfigured):
        scale_throttle_rates(RATES, multiplier)


def test_refuses_a_rate_it_cannot_read_rather_than_passing_it_through():
    with pytest.raises(ImproperlyConfigured, match="broken"):
        scale_throttle_rates({"broken": "ten per minute"}, 2)


def test_the_test_settings_run_at_production_rates():
    # Pinned so a scaled rate can never leak into the throttle tests next door,
    # which measure the production limits.
    assert settings.REST_FRAMEWORK["DEFAULT_THROTTLE_RATES"]["login"] == "10/min"
