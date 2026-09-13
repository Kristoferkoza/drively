"""One error shape leaves the backend.

The default handler already turns an API exception into a body with the right status, so a view rebuilding that body by hand keeps a second copy of the same decision, and the copy is the one that drifts.
"""

import ast

from rest_framework.exceptions import APIException

from apps.payments.exceptions import PaymentCheckoutError
from apps.schools.services.candidate_profile import CandidateProfileTransitionError
from tests.test_views_no_orm import APPS_ROOT, VIEW_ROOTS, _python_files

# The domain refusals a client actually receives, and the status each one
# answers with. The status lives on the class so every call site gives the
# same answer, which is the whole point of not translating it by hand.
WIRE_EXCEPTIONS = {
    PaymentCheckoutError: 400,
    CandidateProfileTransitionError: 409,
}


def test_domain_refusals_answer_through_the_default_handler():
    for exception, expected_status in WIRE_EXCEPTIONS.items():
        assert issubclass(exception, APIException), f"{exception.__name__} needs the handler"
        assert exception.status_code == expected_status


def _hand_built_error_bodies(path):
    """Responses whose body is a detail string taken straight off an exception."""

    found = set()

    def walk(node, label):
        for child in ast.iter_child_nodes(node):
            child_label = label
            if isinstance(child, ast.FunctionDef | ast.AsyncFunctionDef | ast.ClassDef):
                child_label = child.name
            if _is_hand_built_error(child):
                found.add(child_label)
            walk(child, child_label)

    walk(ast.parse(path.read_text(encoding="utf-8")), "<module>")
    return found


def _answers_with_failure(node) -> bool:
    """Whether this ``Response`` call carries a 4xx or 5xx status."""

    for keyword in node.keywords:
        if keyword.arg != "status":
            continue
        value = keyword.value
        if isinstance(value, ast.Constant) and isinstance(value.value, int):
            return value.value >= 400
        if isinstance(value, ast.Attribute):
            return value.attr.startswith(("HTTP_4", "HTTP_5"))
    return False


def _is_hand_built_error(node) -> bool:
    """A refusal written as a body instead of raised as an exception.

    Only a body that is nothing but detail counts: the same dict under a 200 is a success message, and a body adding a machine readable code is a contract of its own that the handler would not have written.
    """

    if not isinstance(node, ast.Call) or not node.args:
        return False
    if getattr(node.func, "id", "") != "Response":
        return False
    body = node.args[0]
    if not isinstance(body, ast.Dict) or len(body.keys) != 1:
        return False
    key = body.keys[0]
    if not isinstance(key, ast.Constant) or key.value != "detail":
        return False
    value = body.values[0]
    if isinstance(value, ast.Call) and getattr(value.func, "id", "") == "str":
        return True
    return _answers_with_failure(node)


def test_no_view_translates_an_exception_into_a_body():
    """Raise the exception instead: the handler writes the body and the status."""

    offenders = {}
    for view_root in VIEW_ROOTS:
        for path in _python_files(APPS_ROOT / view_root):
            translated = _hand_built_error_bodies(path)
            if translated:
                offenders[path.relative_to(APPS_ROOT).as_posix()] = sorted(translated)
    assert offenders == {}
