from ._shared import (
    APIView,
    CourseEnrollmentCreateSerializer,
    CourseEnrollmentSerializer,
    CourseReadinessSerializer,
    IsAuthenticated,
    Response,
    active_course_offers,
    build_course_readiness_payload,
    generics,
    get_object_or_404,
    get_user_course_enrollments,
    status,
)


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
            get_user_course_enrollments(request.user).prefetch_related("documents__attachments__uploaded_by"),
            uuid=course_uuid,
        )
        serializer = CourseReadinessSerializer(
            build_course_readiness_payload(enrollment)
        )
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
