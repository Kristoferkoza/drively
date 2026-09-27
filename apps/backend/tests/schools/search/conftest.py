"""Every test here exercises the marketplace, so it runs with it on; the flag is off by
default, which `tests/schools/test_marketplace_api_flag.py` asserts.
"""

import pytest
from django.test import override_settings


@pytest.fixture(autouse=True)
def marketplace_enabled():
    with override_settings(FEATURE_MARKETPLACE=True):
        yield
