from drf_spectacular.utils import extend_schema
from rest_framework.exceptions import ValidationError as DRFValidationError
from rest_framework.permissions import IsAuthenticated
from rest_framework.response import Response
from rest_framework.views import APIView

from apps.common.pagination import get_limit_query_param, get_offset_query_param

from ..models.choices import OperationsInboxBucket
from ..selectors.operations_inbox import build_school_operations_inbox
from ..serializers.operations_inbox import OperationsInboxResponseSerializer
from .memberships import get_staff_list_membership

_TRUE_VALUES = {"true", "1"}
_FALSE_VALUES = {"false", "0", ""}


def _parse_bucket(request):
    raw = request.query_params.get("bucket")
    if not raw:
        return None
    bucket = raw.upper()
    if bucket not in OperationsInboxBucket.values:
        raise DRFValidationError({"bucket": "Nieprawidłowy kubełek czasu."})
    return bucket


def _parse_urgent(request):
    raw = request.query_params.get("urgent")
    if raw is None:
        return False
    value = str(raw).lower()
    if value in _TRUE_VALUES:
        return True
    if value in _FALSE_VALUES:
        return False
    raise DRFValidationError({"urgent": "Nieprawidłowa wartość filtra pilności."})


@extend_schema(responses=OperationsInboxResponseSerializer)
class SchoolOperationsInboxView(APIView):
    """Unified operational inbox read model (OPS-001, OPS-002).

    See ``apps.schools.selectors.operations_inbox`` for the item shape,
    bucket rules and permission-gated provider registry.

    ``bucket`` and ``urgent`` filter the list, ``limit``/``offset`` page it
    (OPS-002). A rejected filter value is a 400, not a silently ignored
    parameter: an office that believes a filter is applied while the list shows
    everything is worse off than one that sees an error.
    """

    permission_classes = (IsAuthenticated,)

    def get(self, request, school_uuid):
        membership = get_staff_list_membership(request.user, school_uuid)
        inbox = build_school_operations_inbox(
            membership,
            bucket=_parse_bucket(request),
            urgent_only=_parse_urgent(request),
        )

        offset = get_offset_query_param(request)
        limit = get_limit_query_param(request)
        page = {**inbox, "items": inbox["items"][offset : offset + limit]}

        serializer = OperationsInboxResponseSerializer(page)
        return Response(serializer.data)
