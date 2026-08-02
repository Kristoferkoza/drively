from drf_spectacular.utils import extend_schema, extend_schema_view
from rest_framework.permissions import IsAuthenticated
from rest_framework.response import Response
from rest_framework.views import APIView

from ..serializers.message_templates import (
    SchoolMessageTemplateListSerializer,
    SchoolMessageTemplateUpsertSerializer,
)
from ..services.message_templates import build_template_list, upsert_template
from .memberships import get_school_announcement_management_membership


@extend_schema_view(
    get=extend_schema(responses=SchoolMessageTemplateListSerializer),
    put=extend_schema(
        request=SchoolMessageTemplateUpsertSerializer, responses=SchoolMessageTemplateListSerializer
    ),
)
class SchoolMessageTemplateView(APIView):
    """Wording of the messages a school sends (L26-KOM-03).

    Gated like announcements, because it is the same job: deciding what the
    school says to its students. A separate capability for one screen would be
    a permission nobody knows they have.
    """

    permission_classes = (IsAuthenticated,)

    def get(self, request, school_uuid):
        membership = get_school_announcement_management_membership(request.user, school_uuid)
        return Response(
            SchoolMessageTemplateListSerializer(build_template_list(membership.school)).data
        )

    def put(self, request, school_uuid):
        membership = get_school_announcement_management_membership(request.user, school_uuid)
        serializer = SchoolMessageTemplateUpsertSerializer(data=request.data)
        serializer.is_valid(raise_exception=True)
        upsert_template(
            membership.school,
            kind=serializer.validated_data["kind"],
            title=serializer.validated_data["title"],
            body=serializer.validated_data["body"],
        )
        return Response(
            SchoolMessageTemplateListSerializer(build_template_list(membership.school)).data
        )
