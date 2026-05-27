from ._shared import (
    APIView,
    CourseDocument,
    CourseDocumentUpdateSerializer,
    IsAuthenticated,
    Response,
    SchoolCourseDocumentListResponseSerializer,
    SchoolCourseDocumentSerializer,
    apply_school_document_filters,
    get_document_counts,
    get_object_or_404,
    get_positive_int_query_param,
    get_required_course_document_types,
    get_school_course_document_queryset,
    get_school_document_management_membership,
    get_school_document_membership,
    transaction,
)


class SchoolCourseDocumentListView(APIView):
    permission_classes = (IsAuthenticated,)

    def get(self, request, school_uuid):
        membership = get_school_document_membership(request.user, school_uuid)
        base_queryset = get_school_course_document_queryset(membership.school)
        queryset = apply_school_document_filters(base_queryset, request)
        missing_count, needs_correction_count, accepted_count = get_document_counts(queryset)

        total_count = queryset.count()
        offset = get_positive_int_query_param(request, "offset", 0)
        limit = get_positive_int_query_param(request, "limit", 20, max_value=100)
        items = list(queryset[offset : offset + limit])
        required_types_by_enrollment = {
            document.enrollment_id: get_required_course_document_types(document.enrollment)
            for document in items
        }
        serializer = SchoolCourseDocumentListResponseSerializer(
            {
                "items": items,
                "totalCount": total_count,
                "missingCount": missing_count,
                "needsCorrectionCount": needs_correction_count,
                "acceptedCount": accepted_count,
            },
            context={"required_types_by_enrollment": required_types_by_enrollment},
        )
        return Response(serializer.data)


class SchoolCourseDocumentDetailView(APIView):
    permission_classes = (IsAuthenticated,)

    @transaction.atomic
    def patch(self, request, school_uuid, document_uuid):
        membership = get_school_document_management_membership(request.user, school_uuid)
        document = get_object_or_404(
            CourseDocument.objects.select_for_update().select_related(
                "enrollment",
                "enrollment__user",
                "enrollment__course_offer",
                "enrollment__course_offer__category",
                "verified_by",
            ),
            enrollment__school=membership.school,
            uuid=document_uuid,
        )
        serializer = CourseDocumentUpdateSerializer(
            data=request.data,
            context={"request": request},
        )
        serializer.is_valid(raise_exception=True)
        document = serializer.update(document, serializer.validated_data)
        response_serializer = SchoolCourseDocumentSerializer(document)
        return Response(response_serializer.data)
