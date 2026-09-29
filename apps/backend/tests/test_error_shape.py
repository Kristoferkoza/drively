"""One error shape leaves the backend: the default handler decides status and body, and a
request-wide sentence is ``ValidationError("...")`` filed under ``nonFieldErrors``; the
thin handler in ``apps.common.exceptions`` wraps a bare list a service raises.
"""

import ast
import json
import re

from rest_framework import serializers
from rest_framework.exceptions import APIException, PermissionDenied, ValidationError
from rest_framework.response import Response
from rest_framework.settings import api_settings
from rest_framework.test import APIRequestFactory
from rest_framework.views import APIView

from apps.payments.exceptions import PaymentCheckoutError
from apps.schools.services.candidate_profile import CandidateProfileTransitionError
from apps.theory.exceptions import (
    FreeExamLimitReachedError,
    InvalidAnswerError,
    StaleQuestionError,
    TheoryAccessRequiredError,
    TheoryCatalogNotPublishedError,
    UnknownOfflineQuestionsError,
)
from tests.test_views_no_orm import APPS_ROOT, VIEW_ROOTS, _python_files

# The domain refusals a client actually receives, and the status each one
# answers with. The status lives on the class so every call site gives the
# same answer, which is the whole point of not translating it by hand.
WIRE_EXCEPTIONS = {
    PaymentCheckoutError: 400,
    CandidateProfileTransitionError: 409,
    TheoryAccessRequiredError: 403,
    TheoryCatalogNotPublishedError: 404,
    FreeExamLimitReachedError: 403,
    StaleQuestionError: 409,
    InvalidAnswerError: 400,
    UnknownOfflineQuestionsError: 422,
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
    """A refusal written as a body instead of raised: a detail string taken off an exception,
    or any 4xx or 5xx body carrying ``detail``; the same dict under a 200 is a success message.
    """

    if not isinstance(node, ast.Call) or not node.args:
        return False
    if getattr(node.func, "id", "") != "Response":
        return False
    body = node.args[0]
    if not isinstance(body, ast.Dict):
        return False
    detail = next(
        (
            value
            for key, value in zip(body.keys, body.values, strict=True)
            if isinstance(key, ast.Constant) and key.value == "detail"
        ),
        None,
    )
    if detail is None:
        return False
    if (
        len(body.keys) == 1
        and isinstance(detail, ast.Call)
        and getattr(detail.func, "id", "") == "str"
    ):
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


class _ItemSerializer(serializers.Serializer):
    quantity = serializers.IntegerField(min_value=1)


class _ItemListSerializer(serializers.Serializer):
    items = _ItemSerializer(many=True)


def test_a_list_refusal_names_only_the_failing_items_by_index():
    class ListView(_RefusingView):
        def post(self, request):
            _ItemListSerializer(data=request.data).is_valid(raise_exception=True)
            return Response({})

    payload = {"items": [{"quantity": 1}, {"quantity": 0}, {"quantity": 2}]}
    response = ListView.as_view()(APIRequestFactory().post("/", payload, format="json"))
    response.render()

    assert response.status_code == 400
    body = json.loads(response.content)
    assert list(body["items"]) == ["1"]
    assert body["codes"] == {"items": {"1": {"quantity": ["min_value"]}}}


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
        if path != backend_root / "config" / "rest_framework_config.py" and _spells_the_key(path)
    )
    assert spelled == []


# Every refusal carries a code the client can branch on: the three refusal
# classes are raised with `code=`. The ratchet that let `apps/schools` catch up
# is empty and stays so; a new refusal without a code fails here.
REFUSALS = frozenset({"ValidationError", "DRFValidationError", "PermissionDenied", "NotFound"})
REFUSALS_WITHOUT_CODE = {}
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
