from django.shortcuts import get_object_or_404
from drf_spectacular.utils import extend_schema, extend_schema_view
from rest_framework.response import Response
from rest_framework.views import APIView

from apps.common.query_serializers import read_query

from ..serializers.office_tasks import (
    OfficeTaskCreateSerializer,
    OfficeTaskListSerializer,
    OfficeTaskUpdateSerializer,
)
from ..serializers.queries import OfficeTaskListQuerySerializer
from ..services.office_tasks import (
    build_office_task_list,
    create_office_task,
    get_office_tasks,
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
    """Manual office work.

    Gated on managing students rather than viewing them, a task list being what the front desk works from and its rows naming students.
    """

    def get(self, request, school_uuid):
        membership = get_school_student_management_membership(request.user, school_uuid)
        include_done = read_query(OfficeTaskListQuerySerializer, request)["includeDone"]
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
            branch_uuid=serializer.validated_data.get("branchUuid"),
        )
        payload = build_office_task_list(membership)
        return Response(OfficeTaskListSerializer(payload).data, status=201)


@extend_schema(request=OfficeTaskUpdateSerializer, responses=OfficeTaskListSerializer)
class SchoolOfficeTaskDetailView(APIView):
    """Close or reopen one task."""

    def patch(self, request, school_uuid, task_uuid):
        membership = get_school_student_management_membership(request.user, school_uuid)
        task = get_object_or_404(get_office_tasks(membership), uuid=task_uuid)
        serializer = OfficeTaskUpdateSerializer(data=request.data)
        serializer.is_valid(raise_exception=True)
        set_office_task_done(task, done=serializer.validated_data["done"])

        payload = build_office_task_list(membership)
        return Response(OfficeTaskListSerializer(payload).data)
