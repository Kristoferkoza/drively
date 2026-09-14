"""L26-KON-02: an undescribed contract stops shipping unnoticed.

Web and mobile both validate every response with Zod, and `/api/schema/` is what
tells them the shape to expect. It described almost nothing: of 352 operations,
273 had no response schema and 129 of the 158 write operations had no request
body. `POST /schools/public/funnel-events/` said "No response body" and answered
201 with one. Nothing compared the document with the code, so a changed response
reached a client as a parse error rather than as a review comment.

This file is the comparison. The lists in `api_schema_baseline.py` hold what is
still undescribed, and they may only get shorter: an operation that gains a
schema has to leave the list, and one that ships without a schema is refused here
rather than discovered in a client's error state.

**Where this runs.** The row asks for a validator in preflight, and preflight is
a host-side Node script. Generating this schema needs Django, and the backend
container is the only place that has it, so the gate is a backend test and
`pnpm nx check backend` is what runs it. The same constraint put
`verify-evidence.mjs` on the host and this one in the container: each check lives
where it can see what it has to compare.
"""

import pytest
from drf_spectacular.drainage import GENERATOR_STATS
from drf_spectacular.generators import SchemaGenerator

from tests.api_schema_baseline import (
    OPERATIONS_WITHOUT_REQUEST_BODY,
    OPERATIONS_WITHOUT_RESPONSE_SCHEMA,
)

HTTP_METHODS = ("get", "post", "put", "patch", "delete")
WRITE_METHODS = ("post", "put", "patch")

# The generator raises no warning at all: a view method without a return
# annotation used to be described as a string, and the count of those was a
# ratchet down to zero. It stays at zero; every warning is a contract the
# clients cannot read.
TYPE_HINT_WARNING = "unable to resolve type hint"
TYPE_HINT_WARNINGS = 0


@pytest.fixture(scope="module")
def operations():
    """Every operation the published schema describes, as (label, definition)."""

    schema = SchemaGenerator().get_schema(request=None, public=True)
    return [
        (f"{method.upper()} {path}", definition)
        for path, methods in schema.get("paths", {}).items()
        for method, definition in methods.items()
        if method in HTTP_METHODS
    ]


def describes_a_response(definition) -> bool:
    """A 2xx that carries a media type, or a 204 that correctly carries none.

    204 means "no content" and saying so *is* the description - demanding a body
    schema there would ask twenty delete endpoints to document something they are
    forbidden to send. Everything else answering without a declared media type is
    a promise the client cannot check.
    """

    successful = {
        str(status_code): response
        for status_code, response in definition.get("responses", {}).items()
        if str(status_code).startswith("2")
    }
    if any(response.get("content") for response in successful.values()):
        return True
    if set(successful) == {"204"}:
        return True
    # No 2xx at all is an operation that does not answer with a success body:
    # the OAuth entry points redirect, and a 302 is the whole answer.
    return not successful


def undescribed_responses(operations):
    return {label for label, definition in operations if not describes_a_response(definition)}


def undescribed_requests(operations):
    return {
        label
        for label, definition in operations
        if label.split(" ", 1)[0].lower() in WRITE_METHODS and not definition.get("requestBody")
    }


def test_no_new_operation_ships_without_a_response_schema(operations):
    new = sorted(undescribed_responses(operations) - OPERATIONS_WITHOUT_RESPONSE_SCHEMA)

    assert not new, (
        f"These operations answer with a body the schema does not describe: {new}. "
        "Declare it with @extend_schema(responses=...) on the view, so the client "
        "that parses this response knows its shape."
    )


def test_no_new_write_ships_without_a_request_body(operations):
    new = sorted(undescribed_requests(operations) - OPERATIONS_WITHOUT_REQUEST_BODY)

    assert not new, (
        f"These operations accept a body the schema does not describe: {new}. "
        "Declare it with @extend_schema(request=...) on the view."
    )


def test_the_lists_shrink_and_never_lie(operations):
    """An operation that gained a schema has to leave the list.

    Without this the file would quietly become a description of the past, and
    the count in it would stop meaning anything to whoever reads it next.
    """

    fixed_responses = sorted(OPERATIONS_WITHOUT_RESPONSE_SCHEMA - undescribed_responses(operations))
    fixed_requests = sorted(OPERATIONS_WITHOUT_REQUEST_BODY - undescribed_requests(operations))

    assert not fixed_responses, (
        f"These operations now describe their response: {fixed_responses}. "
        "Remove them from OPERATIONS_WITHOUT_RESPONSE_SCHEMA."
    )
    assert not fixed_requests, (
        f"These operations now describe their request: {fixed_requests}. "
        "Remove them from OPERATIONS_WITHOUT_REQUEST_BODY."
    )


def test_the_schema_still_covers_the_whole_api(operations):
    """A shrinking list must mean schemas were added, not paths removed.

    Deleting a route would empty the list just as well, and this is the check
    that tells the two apart.
    """

    labels = {label for label, _ in operations}

    # 352 was the surface on 2026-08-01. The Driver Zone cut removed the job
    # offer and moderation routes it never used, so the floor came down with it
    # rather than the check being deleted: it still catches a route disappearing
    # by accident, which is the only thing it was ever for.
    assert len(labels) >= 346, len(labels)
    assert OPERATIONS_WITHOUT_RESPONSE_SCHEMA <= labels, sorted(
        OPERATIONS_WITHOUT_RESPONSE_SCHEMA - labels
    )


def test_the_rule_reads_the_way_it_is_stated():
    """The rule on an example, so it can be checked without running the suite."""

    silent = ("POST /api/v1/invented/", {"responses": {"201": {"description": ""}}})
    no_content = ("DELETE /api/v1/invented/", {"responses": {"204": {"description": ""}}})
    described = (
        "POST /api/v1/described/",
        {
            "requestBody": {"content": {"application/json": {"schema": {}}}},
            "responses": {"201": {"content": {"application/json": {"schema": {}}}}},
        },
    )

    assert undescribed_responses([silent, described, no_content]) == {"POST /api/v1/invented/"}
    assert undescribed_requests([silent, described]) == {"POST /api/v1/invented/"}
    # A read never carries a request body, so it is never counted as missing one.
    assert undescribed_requests([("GET /api/v1/invented/", {})]) == set()


def test_the_generator_raises_no_warning_outside_the_type_hint_ratchet():
    GENERATOR_STATS.reset()
    with GENERATOR_STATS.silence():
        SchemaGenerator().get_schema(request=None, public=True)
    warnings = sorted(GENERATOR_STATS._warn_cache)
    errors = sorted(GENERATOR_STATS._error_cache)
    GENERATOR_STATS.reset()

    assert not errors, errors
    others = [warning for warning in warnings if TYPE_HINT_WARNING not in warning]
    assert not others, others
    type_hints = len(warnings) - len(others)
    assert type_hints == TYPE_HINT_WARNINGS, (
        f"{type_hints} type hint warnings: set TYPE_HINT_WARNINGS to that number "
        "when it fell, and add the missing annotation when it rose"
    )
