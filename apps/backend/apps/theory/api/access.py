from django.http import Http404
from rest_framework.exceptions import PermissionDenied

from apps.payments.entitlements import user_has_theory_access

from ..constants import (
    DEFAULT_LICENSE_CATEGORY_CODE,
    LICENSE_CATEGORY_CODES,
)
from ..models import TranslationLanguage


def get_license_category_code(request) -> str:
    raw_value = (
        request.query_params.get("license_category")
        or request.query_params.get("licenseCategory")
        or DEFAULT_LICENSE_CATEGORY_CODE
    )
    code = raw_value.upper()
    if code not in LICENSE_CATEGORY_CODES:
        raise Http404
    return code


def resolve_language(request) -> str | None:
    raw = request.query_params.get("lang") or request.query_params.get("language")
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
