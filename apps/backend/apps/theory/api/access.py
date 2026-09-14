from django.http import Http404
from rest_framework.exceptions import PermissionDenied

from apps.common.query_serializers import read_query
from apps.payments.entitlements import user_has_theory_access

from ..constants import (
    DEFAULT_LICENSE_CATEGORY_CODE,
    LICENSE_CATEGORY_CODES,
)
from ..models import TranslationLanguage
from ..serializers import TheoryQuerySerializer


def get_license_category_code(request) -> str:
    query = read_query(TheoryQuerySerializer, request)
    raw_value = (
        query.get("license_category")
        or query.get("licenseCategory")
        or DEFAULT_LICENSE_CATEGORY_CODE
    )
    code = raw_value.upper()
    if code not in LICENSE_CATEGORY_CODES:
        raise Http404
    return code


def resolve_language(request) -> str | None:
    query = read_query(TheoryQuerySerializer, request)
    raw = query.get("lang") or query.get("language")
    if raw and raw in TranslationLanguage.values:
        return raw
    return None


def ensure_theory_paid_access(request):
    if user_has_theory_access(request.user):
        return

    raise PermissionDenied(
        {
            "code": "theory-subscription-required",
            "detail": "Ta funkcja wymaga aktywnej subskrypcji teorii.",
        }
    )
