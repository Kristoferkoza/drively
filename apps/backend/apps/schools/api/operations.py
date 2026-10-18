from drf_spectacular.utils import extend_schema
from rest_framework.response import Response
from rest_framework.views import APIView

from apps.common.query_serializers import read_query

from ..selectors.operations_inbox import build_school_operations_inbox
from ..serializers.operations_inbox import OperationsInboxResponseSerializer
from ..serializers.queries import OperationsInboxQuerySerializer
from .memberships import get_staff_list_membership


@extend_schema(responses=OperationsInboxResponseSerializer)
class SchoolOperationsInboxView(APIView):
    """Unified operational inbox read model.

    A rejected filter value is a 400 rather than a silently ignored parameter, an office believing a filter applies being worse off than one seeing an error.
    """

    def get(self, request, school_uuid):
        membership = get_staff_list_membership(request.user, school_uuid)
        query = read_query(OperationsInboxQuerySerializer, request)
        inbox = build_school_operations_inbox(
            membership,
            bucket=query.get("bucket"),
            event_type=query.get("eventType"),
            urgent_only=query.get("urgent", False),
        )

        offset, limit = query["offset"], query["limit"]
        page = {**inbox, "items": inbox["items"][offset : offset + limit]}

        serializer = OperationsInboxResponseSerializer(page)
        return Response(serializer.data)
