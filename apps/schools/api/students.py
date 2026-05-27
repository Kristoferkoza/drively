from ._shared import (
    APIView,
    CourseDocument,
    CourseReadinessSerializer,
    CourseReadinessUpdateSerializer,
    IsAuthenticated,
    Prefetch,
    Response,
    SchoolStudentDetailSerializer,
    SchoolStudentListResponseSerializer,
    apply_school_student_filters,
    build_enrollment_readiness_payload,
    get_course_exam_queryset,
    get_driving_lesson_queryset,
    get_object_or_404,
    get_limit_query_param,
    get_offset_query_param,
    get_school_student_enrollments,
    get_school_student_management_membership,
    get_school_student_membership,
    order_school_student_enrollments,
)


class SchoolStudentListView(APIView):
    permission_classes = (IsAuthenticated,)

    def get(self, request, school_uuid):
        membership = get_school_student_membership(request.user, school_uuid)
        queryset = get_school_student_enrollments(membership.school)
        queryset = apply_school_student_filters(queryset, request)
        queryset = order_school_student_enrollments(
            queryset,
            request.query_params.get("sortBy")
            or request.query_params.get("sortowanie")
            or "name-asc",
        )

        total_count = queryset.count()
        offset = get_offset_query_param(request)
        limit = get_limit_query_param(request)
        items = list(queryset[offset : offset + limit])

        serializer = SchoolStudentListResponseSerializer(
            {"items": items, "totalCount": total_count}
        )
        return Response(serializer.data)


class SchoolStudentDetailView(APIView):
    permission_classes = (IsAuthenticated,)

    def get(self, request, school_uuid, enrollment_uuid):
        membership = get_school_student_membership(request.user, school_uuid)
        recent_lessons = get_driving_lesson_queryset().order_by("-starts_at", "-id")
        enrollment = get_object_or_404(
            get_school_student_enrollments(membership.school).prefetch_related(
                Prefetch(
                    "driving_lessons",
                    queryset=recent_lessons,
                    to_attr="prefetched_recent_lessons",
                ),
                Prefetch(
                    "documents",
                    queryset=CourseDocument.objects.select_related("verified_by").order_by("type", "id"),
                    to_attr="prefetched_course_documents",
                ),
                Prefetch(
                    "exams",
                    queryset=get_course_exam_queryset().order_by(
                        "scheduled_at",
                        "created_at",
                        "id",
                    ),
                    to_attr="prefetched_course_exams",
                ),
            ),
            uuid=enrollment_uuid,
        )
        serializer = SchoolStudentDetailSerializer(enrollment)
        return Response(serializer.data)


class SchoolStudentReadinessView(APIView):
    permission_classes = (IsAuthenticated,)

    def get(self, request, school_uuid, enrollment_uuid):
        membership = get_school_student_membership(request.user, school_uuid)
        enrollment = get_object_or_404(
            get_school_student_enrollments(membership.school).prefetch_related("documents__attachments__uploaded_by"),
            uuid=enrollment_uuid,
        )
        serializer = CourseReadinessSerializer(
            build_enrollment_readiness_payload(enrollment)
        )
        return Response(serializer.data)

    def patch(self, request, school_uuid, enrollment_uuid):
        membership = get_school_student_management_membership(request.user, school_uuid)
        enrollment = get_object_or_404(
            get_school_student_enrollments(membership.school).prefetch_related("documents__attachments__uploaded_by"),
            uuid=enrollment_uuid,
        )
        serializer = CourseReadinessUpdateSerializer(data=request.data)
        serializer.is_valid(raise_exception=True)
        serializer.save(enrollment=enrollment, updated_by=request.user)

        refreshed = get_object_or_404(
            get_school_student_enrollments(membership.school).prefetch_related("documents__attachments__uploaded_by"),
            uuid=enrollment_uuid,
        )
        response_serializer = CourseReadinessSerializer(
            build_enrollment_readiness_payload(refreshed)
        )
        return Response(response_serializer.data)
