"""One error shape leaves the backend.

The default handler already turns an API exception into a body with the right status, so a view rebuilding that body by hand keeps a second copy of the same decision, and the copy is the one that drifts.

A sentence about the whole request has one key, ``nonFieldErrors``, and one
way to raise it: ``ValidationError("...")``. A serializer's ``validate()`` files
it there through ``NON_FIELD_ERRORS_KEY``; a service raising the same thing on a
view's behalf used to answer as a bare list, which is why the handler in
``apps.common.exceptions`` exists. It is thin on purpose: the default handler
still decides the status and the body, and the only thing added is the wrap
around that list. Nobody spells the key by hand, so nobody can misspell it.
"""

import ast
import re

from rest_framework import serializers
from rest_framework.exceptions import APIException, PermissionDenied, ValidationError
from rest_framework.response import Response
from rest_framework.settings import api_settings
from rest_framework.test import APIRequestFactory
from rest_framework.views import APIView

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


NON_FIELD_KEY = "nonFieldErrors"


class _RefusingSerializer(serializers.Serializer):
    name = serializers.CharField()

    def validate(self, attrs):
        raise serializers.ValidationError("Nie da się tego zapisać.")


def _refuse_in_a_service():
    raise ValidationError("Nie da się tego zapisać.")


class _RefusingView(APIView):
    authentication_classes = ()
    permission_classes = ()
    throttle_classes = ()

    def post(self, request):
        _refuse_in_a_service()
        return Response({})


def test_a_sentence_from_validate_files_under_the_non_field_key():
    assert api_settings.NON_FIELD_ERRORS_KEY == NON_FIELD_KEY
    serializer = _RefusingSerializer(data={"name": "x"})
    assert not serializer.is_valid()
    assert serializer.errors == {NON_FIELD_KEY: ["Nie da się tego zapisać."]}


def test_a_sentence_from_a_service_answers_under_the_same_key():
    request = APIRequestFactory().post("/", {}, format="json")
    response = _RefusingView.as_view()(request)
    assert response.status_code == 400
    assert response.data == {NON_FIELD_KEY: ["Nie da się tego zapisać."], "codes": ["invalid"]}


def test_a_field_keyed_refusal_passes_through_the_handler_untouched():
    class FieldView(_RefusingView):
        def post(self, request):
            raise ValidationError({"name": ["Zajęte."]})

    response = FieldView.as_view()(APIRequestFactory().post("/", {}, format="json"))
    assert response.data == {"name": ["Zajęte."], "codes": {"name": ["invalid"]}}


def _spells_the_key(path) -> bool:
    tree = ast.parse(path.read_text(encoding="utf-8"))
    return any(
        isinstance(node, ast.Constant) and node.value == NON_FIELD_KEY for node in ast.walk(tree)
    )


def test_the_key_is_spelled_only_in_the_setting():
    """Raise the sentence; the setting and the handler put it under the key."""

    backend_root = APPS_ROOT.parent
    spelled = sorted(
        path.relative_to(backend_root).as_posix()
        for root in (APPS_ROOT, backend_root / "config")
        for path in _python_files(root)
        if path != backend_root / "config" / "settings.py" and _spells_the_key(path)
    )
    assert spelled == []


# Every refusal carries a code the client can branch on. The three refusal
# classes are raised with `code=`; `apps/schools` is still on a ratchet, one
# count per file, and the count may only fall.
REFUSALS = frozenset({"ValidationError", "DRFValidationError", "PermissionDenied", "NotFound"})
REFUSALS_WITHOUT_CODE = {
    "schools/api/branches.py": 1,
    "schools/api/calendar.py": 7,
    "schools/api/completion_certificates.py": 1,
    "schools/api/course_closure.py": 1,
    "schools/api/instructor_settlements.py": 1,
    "schools/api/lesson_slots.py": 2,
    "schools/api/lessons.py": 2,
    "schools/api/memberships.py": 3,
    "schools/api/staff.py": 2,
    "schools/api/student_theory_access.py": 1,
    "schools/api/students.py": 2,
    "schools/api/theory.py": 4,
    "schools/api/vehicles.py": 1,
    "schools/capabilities.py": 1,
    "schools/models/leads.py": 1,
    "schools/models/lesson_documentation.py": 2,
    "schools/models/lessons.py": 1,
    "schools/models/schools.py": 1,
    "schools/models/services.py": 6,
    "schools/selectors/finances.py": 1,
    "schools/serializers/availability.py": 16,
    "schools/serializers/calendar.py": 7,
    "schools/serializers/document_bulk_export.py": 1,
    "schools/serializers/documents/write.py": 4,
    "schools/serializers/enrollments/create.py": 16,
    "schools/serializers/exams.py": 5,
    "schools/serializers/finances.py": 1,
    "schools/serializers/leads.py": 3,
    "schools/serializers/lesson_documentation.py": 9,
    "schools/serializers/lessons.py": 8,
    "schools/serializers/pricing.py": 5,
    "schools/serializers/queries.py": 2,
    "schools/serializers/service_orders.py": 1,
    "schools/serializers/services.py": 7,
    "schools/serializers/settings.py": 3,
    "schools/serializers/staff/join_requests.py": 4,
    "schools/serializers/staff/members.py": 2,
    "schools/serializers/student_leads.py": 3,
    "schools/serializers/theory.py": 1,
    "schools/serializers/user_calendar.py": 2,
    "schools/serializers/vehicles.py": 4,
    "schools/services/availability.py": 2,
    "schools/services/bookable_slot_generation.py": 3,
    "schools/services/bookable_slots.py": 32,
    "schools/services/branches.py": 3,
    "schools/services/completion_certificate_document.py": 1,
    "schools/services/completion_certificates.py": 2,
    "schools/services/course_chat.py": 3,
    "schools/services/course_closure.py": 3,
    "schools/services/document_bulk_export.py": 1,
    "schools/services/installments.py": 4,
    "schools/services/instructor_proposals.py": 7,
    "schools/services/instructor_settlements.py": 1,
    "schools/services/internal_exam_sheet.py": 5,
    "schools/services/lesson_daily_limit.py": 1,
    "schools/services/lesson_documentation/amendments.py": 26,
    "schools/services/lesson_documentation/audit.py": 1,
    "schools/services/lesson_documentation/card.py": 1,
    "schools/services/lesson_documentation/completion.py": 1,
    "schools/services/lesson_documentation/entry_state.py": 5,
    "schools/services/lesson_documentation/mutations.py": 15,
    "schools/services/lesson_documentation/payload.py": 3,
    "schools/services/lesson_documentation/student_signature.py": 3,
    "schools/services/lesson_mutations.py": 13,
    "schools/services/lessons.py": 18,
    "schools/services/membership.py": 7,
    "schools/services/message_templates.py": 3,
    "schools/services/office_tasks.py": 3,
    "schools/services/student_enrollment.py": 3,
    "schools/services/student_instructors.py": 3,
    "schools/services/student_leads.py": 3,
    "schools/services/student_lesson_booking.py": 4,
    "schools/services/student_lesson_changes.py": 3,
    "schools/services/student_lesson_portal.py": 2,
    "schools/signals.py": 1,
}
SNAKE_CASE_CODE = re.compile(r"^[a-z]+(?:_[a-z0-9]+)*$")


def _refusals_without_code():
    """``{relative path: count}`` of ``raise ValidationError(...)`` and kin raised with no ``code=``."""

    counts = {}
    literal_codes = []
    for path in _python_files(APPS_ROOT):
        if "migrations" in path.parts:
            continue
        for node in ast.walk(ast.parse(path.read_text(encoding="utf-8"))):
            if not isinstance(node, ast.Raise) or not isinstance(node.exc, ast.Call):
                continue
            call = node.exc
            if _called_name(call) not in REFUSALS:
                continue
            code = next((keyword.value for keyword in call.keywords if keyword.arg == "code"), None)
            key = path.relative_to(APPS_ROOT).as_posix()
            if code is None:
                counts[key] = counts.get(key, 0) + 1
            elif isinstance(code, ast.Constant):
                literal_codes.append((f"{key}:{node.lineno}", code.value))
    return counts, literal_codes


def _called_name(call):
    return getattr(call.func, "id", "") or getattr(call.func, "attr", "")


def test_every_refusal_outside_the_ratchet_carries_a_code():
    counts, _ = _refusals_without_code()
    assert counts == REFUSALS_WITHOUT_CODE, (
        "a refusal raised without code=; add the code, or lower the file's count on the "
        "ratchet when one went away"
    )


def test_every_literal_code_is_snake_case_english():
    _, literal_codes = _refusals_without_code()
    offenders = [
        (site, code)
        for site, code in literal_codes
        if not isinstance(code, str) or not SNAKE_CASE_CODE.match(code)
    ]
    assert offenders == []


def test_the_handler_files_the_codes_beside_the_body():
    class CodedView(_RefusingView):
        def post(self, request):
            raise ValidationError(
                {"availability": ["Termin zajęty."]}, code="outside_instructor_availability"
            )

    response = CodedView.as_view()(APIRequestFactory().post("/", {}, format="json"))
    assert response.data == {
        "availability": ["Termin zajęty."],
        "codes": {"availability": ["outside_instructor_availability"]},
    }

    bare = _RefusingView.as_view()(APIRequestFactory().post("/", {}, format="json"))
    assert bare.data["codes"] == ["invalid"]

    class DeniedView(_RefusingView):
        def post(self, request):
            raise PermissionDenied("Brak dostępu.", code="school_closed")

    denied = DeniedView.as_view()(APIRequestFactory().post("/", {}, format="json"))
    assert denied.data == {"detail": "Brak dostępu.", "codes": "school_closed"}
