from rest_framework.permissions import IsAuthenticated
from rest_framework.response import Response
from rest_framework.views import APIView

from ..selectors.operations_inbox import build_school_operations_inbox
from ..serializers.operations_inbox import OperationsInboxResponseSerializer
from .memberships import get_staff_list_membership


class SchoolOperationsInboxView(APIView):
    """Unified operational inbox read model (OPS-001, OPS-002).

    See ``apps.schools.selectors.operations_inbox`` for the item shape,
    bucket rules and permission-gated provider registry.
    """

    permission_classes = (IsAuthenticated,)

    def get(self, request, school_uuid):
        membership = get_staff_list_membership(request.user, school_uuid)
        inbox = build_school_operations_inbox(membership)
        serializer = OperationsInboxResponseSerializer(inbox)
        return Response(serializer.data)
