"""Every test in this directory exercises the marketplace, so it runs with it on.

The flag is off by default in production (SCOPE-03), which is what the pair of
tests in `tests/schools/test_marketplace_api_flag.py` asserts. These tests are
about what the discovery API answers when it is switched on, and saying so once
here beats repeating an override in twenty-two files.
"""

import pytest
from django.test import override_settings


@pytest.fixture(autouse=True)
def marketplace_enabled():
    with override_settings(FEATURE_MARKETPLACE=True):
        yield
