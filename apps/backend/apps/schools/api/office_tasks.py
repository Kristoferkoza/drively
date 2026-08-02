from django.shortcuts import get_object_or_404
from drf_spectacular.utils import extend_schema, extend_schema_view
from rest_framework.permissions import IsAuthenticated
from rest_framework.response import Response
from rest_framework.views import APIView

from ..models import OfficeTask
from ..serializers.office_tasks import (
    OfficeTaskCreateSerializer,
    OfficeTaskListSerializer,
    OfficeTaskUpdateSerializer,
)
from ..services.office_tasks import (
    build_office_task_list,
    create_office_task,
    set_office_task_done,
)
from .memberships import get_school_student_management_membership


@extend_schema_view(
    get=extend_schema(responses=OfficeTaskListSerializer),
    post=extend_schema(
        request=OfficeTaskCreateSerializer, responses={201: OfficeTaskListSerializer}
    ),
)
class SchoolOfficeTaskListView(APIView):
    """Manual office work (L26-OPS-04).

    Gated on managing students rather than merely viewing them: a task list is
    what the front desk works from, and its rows name students.
    """

    permission_classes = (IsAuthenticated,)

    def get(self, request, school_uuid):
        membership = get_school_student_management_membership(request.user, school_uuid)
        include_done = request.query_params.get("zrobione") == "1"
        payload = build_office_task_list(membership, include_done=include_done)
        return Response(OfficeTaskListSerializer(payload).data)

    def post(self, request, school_uuid):
        membership = get_school_student_management_membership(request.user, school_uuid)
        serializer = OfficeTaskCreateSerializer(data=request.data)
        serializer.is_valid(raise_exception=True)
        create_office_task(
            membership,
            title=serializer.validated_data["title"],
            note=serializer.validated_data.get("note", ""),
            due_on=serializer.validated_data.get("dueOn"),
            assignee_uuid=serializer.validated_data.get("assigneeUuid"),
            course_uuid=serializer.validated_data.get("courseUuid"),
        )
        payload = build_office_task_list(membership)
        return Response(OfficeTaskListSerializer(payload).data, status=201)


@extend_schema(request=OfficeTaskUpdateSerializer, responses=OfficeTaskListSerializer)
class SchoolOfficeTaskDetailView(APIView):
    """Close or reopen one task (L26-OPS-04)."""

    permission_classes = (IsAuthenticated,)

    def patch(self, request, school_uuid, task_uuid):
        membership = get_school_student_management_membership(request.user, school_uuid)
        task = get_object_or_404(
            OfficeTask.objects.filter(school=membership.school), uuid=task_uuid
        )
        serializer = OfficeTaskUpdateSerializer(data=request.data)
        serializer.is_valid(raise_exception=True)
        set_office_task_done(task, done=serializer.validated_data["done"])

        payload = build_office_task_list(membership)
        return Response(OfficeTaskListSerializer(payload).data)
