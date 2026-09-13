from django.shortcuts import get_object_or_404
from drf_spectacular.utils import extend_schema, extend_schema_view
from rest_framework.exceptions import ValidationError
from rest_framework.response import Response
from rest_framework.views import APIView

from apps.common.pagination import get_limit_query_param, get_offset_query_param

from ..capabilities import has_capability
from ..models import TheorySession
from ..selectors.theory import (
    get_attendance_candidates,
    get_school_theory_sessions,
    get_session_attendance,
    get_theory_instructor_options,
    is_theory_session_scope_narrowed_to_instructor,
    with_attendance_counts,
)
from ..serializers.theory import (
    TheoryAttendanceWriteSerializer,
    TheorySessionDetailSerializer,
    TheorySessionInstructorSerializer,
    TheorySessionListResponseSerializer,
    TheorySessionSerializer,
    TheorySessionWriteSerializer,
)
from ..services.branches import resolve_creation_branch
from ..services.theory import set_session_attendance
from .memberships import get_school_student_membership


def _may_manage(membership, session=None) -> bool:
    """Who may create a class and mark its attendance.

    The office runs the timetable and the lecturer marks their own class, because attendance taken by anyone else is how a register drifts.
    """
    if has_capability(membership, "students:manage"):
        return True
    return session is not None and session.instructor_id == membership.pk


@extend_schema_view(
    get=extend_schema(responses=TheorySessionListResponseSerializer),
    post=extend_schema(
        request=TheorySessionWriteSerializer, responses={201: TheorySessionSerializer}
    ),
)
class SchoolTheorySessionListView(APIView):
    """Theory classes of the school."""

    def get(self, request, school_uuid):
        membership = get_school_student_membership(request.user, school_uuid)
        queryset = with_attendance_counts(get_school_theory_sessions(membership))

        total_count = queryset.count()
        offset = get_offset_query_param(request)
        limit = get_limit_query_param(request)
        scoped_to_own_sessions = is_theory_session_scope_narrowed_to_instructor(membership)
        serializer = TheorySessionListResponseSerializer(
            {
                "items": list(queryset[offset : offset + limit]),
                "totalCount": total_count,
                "scopedToOwnSessions": scoped_to_own_sessions,
            }
        )
        return Response(serializer.data)

    def post(self, request, school_uuid):
        membership = get_school_student_membership(request.user, school_uuid)
        if not _may_manage(membership):
            return Response(
                {"detail": "Nie masz uprawnień do planowania zajęć teoretycznych."},
                status=403,
            )

        payload = TheorySessionWriteSerializer(data=request.data)
        payload.is_valid(raise_exception=True)
        data = payload.validated_data

        instructor = None
        instructor_uuid = data.get("instructorUuid")
        if instructor_uuid:
            # The list the form's picker offers, active and within the
            # planner's reach: letting a POST pin a class to someone the
            # picker never offered would contradict the selector's docstring.
            instructor = get_object_or_404(
                get_theory_instructor_options(membership), user__uuid=instructor_uuid
            )

        session = TheorySession.objects.create(
            school=membership.school,
            branch=resolve_creation_branch(membership, data.get("branchUuid")),
            topic=data["topic"],
            location=data["location"],
            starts_at=data["startsAt"],
            ends_at=data["endsAt"],
            notes=data.get("notes", ""),
            instructor=instructor,
            created_by=request.user,
        )
        created = with_attendance_counts(
            TheorySession.objects.filter(pk=session.pk).select_related(
                "instructor", "instructor__user", "branch"
            )
        ).first()
        return Response(TheorySessionSerializer(created).data, status=201)


@extend_schema(responses=TheorySessionInstructorSerializer(many=True))
class SchoolTheorySessionInstructorOptionsView(APIView):
    """Staff the office may name as the instructor when planning a class.

    Gated like planning a class itself, so the picker offers nothing to somebody who could not submit the field.
    """

    def get(self, request, school_uuid):
        membership = get_school_student_membership(request.user, school_uuid)
        if not _may_manage(membership):
            return Response(
                {"detail": "Nie masz uprawnień do planowania zajęć teoretycznych."},
                status=403,
            )
        options = get_theory_instructor_options(membership)
        return Response(TheorySessionInstructorSerializer(options, many=True).data)


@extend_schema_view(
    get=extend_schema(responses=TheorySessionDetailSerializer),
    put=extend_schema(
        request=TheoryAttendanceWriteSerializer,
        responses=TheorySessionDetailSerializer,
    ),
)
class SchoolTheorySessionDetailView(APIView):
    """One theory class with its attendance sheet."""

    def _get_session(self, membership, session_uuid):
        return get_object_or_404(
            with_attendance_counts(get_school_theory_sessions(membership)),
            uuid=session_uuid,
        )

    def get(self, request, school_uuid, session_uuid):
        membership = get_school_student_membership(request.user, school_uuid)
        session = self._get_session(membership, session_uuid)
        serializer = TheorySessionDetailSerializer(
            {
                "session": session,
                "attendance": list(get_session_attendance(session)),
                "candidates": list(get_attendance_candidates(session, membership)),
                "canManage": _may_manage(membership, session),
            }
        )
        return Response(serializer.data)

    def put(self, request, school_uuid, session_uuid):
        membership = get_school_student_membership(request.user, school_uuid)
        session = self._get_session(membership, session_uuid)
        if not _may_manage(membership, session):
            return Response(
                {"detail": "Nie masz uprawnień do zapisu obecności na tych zajęciach."},
                status=403,
            )

        payload = TheoryAttendanceWriteSerializer(data=request.data)
        payload.is_valid(raise_exception=True)

        wanted = payload.validated_data["entries"]
        # The sheet saves what the sheet offered, so the write resolves through
        # `get_attendance_candidates` too, and an id outside that list is
        # refused rather than dropped into a 200 with a name missing.
        enrollments = {
            enrollment.uuid: enrollment
            for enrollment in get_attendance_candidates(session, membership).filter(
                uuid__in=[entry["enrollmentUuid"] for entry in wanted]
            )
        }
        if len(enrollments) != len({entry["enrollmentUuid"] for entry in wanted}):
            raise ValidationError(
                {
                    "entries": (
                        "Nie wszyscy wskazani kursanci są na liście obecności tych "
                        "zajęć. Odśwież listę i zapisz ponownie."
                    )
                }
            )
        entries = [
            (
                enrollments[entry["enrollmentUuid"]],
                entry["status"],
                entry.get("note", ""),
            )
            for entry in wanted
        ]
        set_session_attendance(session, entries=entries, marked_by=request.user)

        refreshed = self._get_session(membership, session_uuid)
        serializer = TheorySessionDetailSerializer(
            {
                "session": refreshed,
                "attendance": list(get_session_attendance(refreshed)),
                "candidates": list(get_attendance_candidates(refreshed, membership)),
                "canManage": True,
            }
        )
        return Response(serializer.data)
