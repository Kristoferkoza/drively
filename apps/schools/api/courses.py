from django.shortcuts import get_object_or_404
from rest_framework import generics, status
from rest_framework.permissions import IsAuthenticated
from rest_framework.response import Response
from rest_framework.views import APIView

from ..selectors.course_offers import active_course_offers
from ..selectors.students import get_user_course_enrollments
from ..serializers.enrollments.create import CourseEnrollmentCreateSerializer
from ..serializers.enrollments.read import CourseEnrollmentSerializer
from ..serializers.readiness import CourseReadinessSerializer
from ..services.readiness import build_readiness_payload


class MyCourseEnrollmentListView(generics.ListAPIView):
    permission_classes = (IsAuthenticated,)
    serializer_class = CourseEnrollmentSerializer

    def get_queryset(self):
        return get_user_course_enrollments(self.request.user)


class MyCourseEnrollmentDetailView(generics.RetrieveAPIView):
    permission_classes = (IsAuthenticated,)
    serializer_class = CourseEnrollmentSerializer
    lookup_field = "uuid"
    lookup_url_kwarg = "course_uuid"

    def get_queryset(self):
        return get_user_course_enrollments(self.request.user)


class MyCourseReadinessView(APIView):
    permission_classes = (IsAuthenticated,)

    def get(self, request, course_uuid):
        enrollment = get_object_or_404(
            get_user_course_enrollments(request.user).prefetch_related(
                "documents__attachments__uploaded_by"
            ),
            uuid=course_uuid,
        )
        serializer = CourseReadinessSerializer(build_readiness_payload(enrollment))
        return Response(serializer.data)


class CourseOfferEnrollmentCreateView(APIView):
    permission_classes = (IsAuthenticated,)

    def post(self, request, course_uuid):
        offer = get_object_or_404(active_course_offers(), uuid=course_uuid)
        serializer = CourseEnrollmentCreateSerializer(
            data=request.data,
            context={
                "request": request,
                "offer": offer,
            },
        )
        serializer.is_valid(raise_exception=True)
        enrollment = serializer.save()
        return Response(
            serializer.to_representation(enrollment),
            status=status.HTTP_201_CREATED,
        )
