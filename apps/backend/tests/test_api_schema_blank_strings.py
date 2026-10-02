"""An optional formatted string is offered as anyOf, so an empty value validates against the schema."""

from drf_spectacular.generators import SchemaGenerator

from config.api_schema import BLANK_STRING


def _blank_alternatives(node, found):
    if isinstance(node, dict):
        for keyword in ("oneOf", "anyOf"):
            variants = node.get(keyword)
            if isinstance(variants, list) and BLANK_STRING in variants:
                found.append(keyword)
        for value in node.values():
            _blank_alternatives(value, found)
    elif isinstance(node, list):
        for value in node:
            _blank_alternatives(value, found)
    return found


def test_no_blank_alternative_is_left_as_one_of():
    schema = SchemaGenerator().get_schema(request=None, public=True)
    found = _blank_alternatives(schema, [])

    # The scan has to reach the fields at all, or an empty list proves nothing.
    assert "anyOf" in found
    assert "oneOf" not in found
