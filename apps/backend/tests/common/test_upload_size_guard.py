"""The header guard that refuses an oversized upload before the body is read.

Without it the request is parsed to a temporary file first, so the server spends the whole upload before saying no.
"""

from types import SimpleNamespace

import pytest
from rest_framework import serializers

from apps.common.image_uploads import validate_content_length

LIMIT = 10 * 1024 * 1024


def _request(content_length):
    meta = {} if content_length is None else {"CONTENT_LENGTH": content_length}
    return SimpleNamespace(META=meta)


def test_a_request_without_a_length_header_is_left_to_the_serializer():
    validate_content_length(_request(None), LIMIT)


def test_a_length_that_is_not_a_number_is_left_to_the_serializer():
    validate_content_length(_request("dziesięć"), LIMIT)


def test_a_length_above_the_limit_is_refused_with_the_caller_s_field_and_code():
    with pytest.raises(serializers.ValidationError) as refusal:
        validate_content_length(
            _request(str(LIMIT + 1)), LIMIT, field="file", code="file_too_large"
        )

    assert refusal.value.get_codes() == {"file": "file_too_large"}
    assert "10" in str(refusal.value.detail["file"])
