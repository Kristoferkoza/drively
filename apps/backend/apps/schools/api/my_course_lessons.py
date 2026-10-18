from drf_spectacular.utils import extend_schema
from rest_framework import generics, status
from rest_framework.response import Response
from rest_framework.views import APIView

from apps.common.query_serializers import read_query

from ..serializers.lesson_documentation import (
    MyCourseLessonCardSerializer,
)
from ..serializers.lessons import DrivingLessonSerializer
from ..serializers.my_course_lessons import (
    LessonSlotQuerySerializer,
    MyCourseBookableDaysResponseSerializer,
    MyCourseCalendarRangeQuerySerializer,
    MyCourseCalendarRangeResponseSerializer,
    MyCourseLessonCancelSerializer,
    MyCourseLessonProposalResponseSerializer,
    MyCourseLessonRescheduleSerializer,
    MyCourseLessonReservationSerializer,
    MyCourseLessonSlotResponseSerializer,
)
from ..serializers.queries import (
    LessonLimitQuerySerializer,
)
from ..services.lesson_documentation import (
    get_student_lesson_cards_awaiting_signature,
    sign_lesson_official_entry_as_student,
)
from ..services.student_calendar import (
    build_student_course_bookable_days,
    build_student_course_calendar_range,
)
from ..services.student_lesson_booking import reserve_student_course_lesson
from ..services.student_lesson_changes import (
    cancel_student_course_lesson,
    reschedule_student_course_lesson,
)
from ..services.student_lesson_portal import (
    build_student_course_lesson_slot_response,
    get_student_upcoming_driving_lessons,
    respond_to_student_course_lesson_proposal,
)


@extend_schema(responses=DrivingLessonSerializer(many=True))
class MyUpcomingDrivingLessonListView(generics.ListAPIView):
    serializer_class = DrivingLessonSerializer

    def get_queryset(self):
        return get_student_upcoming_driving_lessons(
            student_user=self.request.user,
            limit=read_query(LessonLimitQuerySerializer, self.request)["limit"],
        )


@extend_schema(responses=MyCourseLessonSlotResponseSerializer)
class MyCourseLessonAvailableSlotListView(APIView):

    def get(self, request, course_uuid):
        serializer = LessonSlotQuerySerializer(data=request.query_params)
        serializer.is_valid(raise_exception=True)
        response_serializer = MyCourseLessonSlotResponseSerializer(
            build_student_course_lesson_slot_response(
                student_user=request.user,
                course_uuid=course_uuid,
                query=serializer.validated_data,
            )
        )
        return Response(response_serializer.data)


@extend_schema(responses=MyCourseCalendarRangeResponseSerializer)
class MyCourseCalendarRangeView(APIView):

    def get(self, request, course_uuid):
        serializer = MyCourseCalendarRangeQuerySerializer(data=request.query_params)
        serializer.is_valid(raise_exception=True)
        response_serializer = MyCourseCalendarRangeResponseSerializer(
            build_student_course_calendar_range(
                student_user=request.user,
                course_uuid=course_uuid,
                query=serializer.validated_data,
            )
        )
        return Response(response_serializer.data)


@extend_schema(responses=MyCourseBookableDaysResponseSerializer)
class MyCourseBookableDaysView(APIView):

    def get(self, request, course_uuid):
        days = build_student_course_bookable_days(
            student_user=request.user,
            course_uuid=course_uuid,
            query=read_query(MyCourseCalendarRangeQuerySerializer, request),
        )
        return Response(MyCourseBookableDaysResponseSerializer(days).data)


@extend_schema(
    request=MyCourseLessonReservationSerializer, responses={201: DrivingLessonSerializer}
)
class MyCourseLessonReservationView(APIView):

    def post(self, request, course_uuid):
        serializer = MyCourseLessonReservationSerializer(data=request.data)
        serializer.is_valid(raise_exception=True)

        lesson = reserve_student_course_lesson(
            student_user=request.user,
            course_uuid=course_uuid,
            data=serializer.validated_data,
        )
        response_serializer = DrivingLessonSerializer(
            lesson,
            context={"request": request},
        )
        return Response(response_serializer.data, status=status.HTTP_201_CREATED)


@extend_schema(request=MyCourseLessonProposalResponseSerializer, responses=DrivingLessonSerializer)
class MyCourseLessonProposalResponseView(APIView):

    def patch(self, request, course_uuid, lesson_uuid):
        serializer = MyCourseLessonProposalResponseSerializer(data=request.data)
        serializer.is_valid(raise_exception=True)

        lesson = respond_to_student_course_lesson_proposal(
            student_user=request.user,
            course_uuid=course_uuid,
            lesson_uuid=lesson_uuid,
            accepted=serializer.validated_data["accepted"],
        )

        response_serializer = DrivingLessonSerializer(
            lesson,
            context={"request": request},
        )
        return Response(response_serializer.data)


@extend_schema(request=MyCourseLessonCancelSerializer, responses=DrivingLessonSerializer)
class MyCourseLessonCancelView(APIView):

    def post(self, request, course_uuid, lesson_uuid):
        serializer = MyCourseLessonCancelSerializer(data=request.data)
        serializer.is_valid(raise_exception=True)

        lesson = cancel_student_course_lesson(
            student_user=request.user,
            course_uuid=course_uuid,
            lesson_uuid=lesson_uuid,
            reason=serializer.validated_data.get("reason", ""),
        )
        response_serializer = DrivingLessonSerializer(
            lesson,
            context={"request": request},
        )
        return Response(response_serializer.data)


@extend_schema(responses=MyCourseLessonCardSerializer(many=True))
class MyCourseLessonCardListView(APIView):

    def get(self, request, course_uuid):
        entries = get_student_lesson_cards_awaiting_signature(
            student_user=request.user,
            course_uuid=course_uuid,
        )
        serializer = MyCourseLessonCardSerializer(
            entries,
            many=True,
            context={"request": request},
        )
        return Response(serializer.data)


@extend_schema(request=None, responses=MyCourseLessonCardSerializer)
class MyCourseLessonSignatureView(APIView):

    def post(self, request, course_uuid, lesson_uuid):
        official_entry = sign_lesson_official_entry_as_student(
            student_user=request.user,
            course_uuid=course_uuid,
            lesson_uuid=lesson_uuid,
        )
        serializer = MyCourseLessonCardSerializer(
            official_entry,
            context={"request": request},
        )
        return Response(serializer.data)


@extend_schema(request=MyCourseLessonRescheduleSerializer, responses=DrivingLessonSerializer)
class MyCourseLessonRescheduleView(APIView):

    def post(self, request, course_uuid, lesson_uuid):
        serializer = MyCourseLessonRescheduleSerializer(data=request.data)
        serializer.is_valid(raise_exception=True)

        lesson = reschedule_student_course_lesson(
            student_user=request.user,
            course_uuid=course_uuid,
            lesson_uuid=lesson_uuid,
            data=serializer.validated_data,
        )
        response_serializer = DrivingLessonSerializer(
            lesson,
            context={"request": request},
        )
        return Response(response_serializer.data, status=status.HTTP_201_CREATED)
