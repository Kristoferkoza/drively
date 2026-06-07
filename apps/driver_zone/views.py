from rest_framework.exceptions import NotFound
from rest_framework.permissions import IsAuthenticated
from rest_framework.response import Response
from rest_framework.views import APIView

from apps.common.pagination import get_limit_query_param, get_offset_query_param

from apps.driver_zone.selectors.posts import (
    DriverZonePostFilters,
    get_driver_zone_filter_options,
    get_driver_zone_post_page,
    get_published_driver_zone_post_by_uuid,
)
from apps.driver_zone.serializers import (
    DriverZoneEducationalMaterialSubmissionSerializer,
    DriverZoneJobOfferSubmissionSerializer,
    DriverZonePostFilterOptionsSerializer,
    DriverZonePostKindListSerializer,
    DriverZonePostListResponseSerializer,
    DriverZonePostSerializer,
    get_driver_zone_kind_payload,
)
from apps.driver_zone.services.submissions import (
    create_educational_material_submission,
    create_job_offer_submission,
)


class DriverZonePostListView(APIView):
    permission_classes = (IsAuthenticated,)

    def get(self, request):
        offset = get_offset_query_param(request)
        limit = get_limit_query_param(request, default=12)
        page = get_driver_zone_post_page(
            filters=DriverZonePostFilters(
                kind=request.query_params.get("kind"),
                search=request.query_params.get("search", ""),
                license_category=request.query_params.get("licenseCategory", ""),
                tag=request.query_params.get("tag", ""),
                city=request.query_params.get("city", ""),
                job_offer_type=request.query_params.get("jobOfferType", ""),
                job_work_mode=request.query_params.get("jobWorkMode", ""),
                job_experience_level=request.query_params.get(
                    "jobExperienceLevel",
                    "",
                ),
                job_salary_range=request.query_params.get("jobSalaryRange", ""),
            ),
            offset=offset,
            limit=limit,
        )
        serializer = DriverZonePostListResponseSerializer(
            {
                "items": page.items,
                "totalCount": page.total_count,
            }
        )
        return Response(serializer.data)


class DriverZonePostDetailView(APIView):
    permission_classes = (IsAuthenticated,)

    def get(self, request, post_uuid):
        post = get_published_driver_zone_post_by_uuid(post_uuid)

        if not post:
            raise NotFound()

        serializer = DriverZonePostSerializer(post)
        return Response(serializer.data)


class DriverZoneEducationalMaterialSubmissionView(APIView):
    permission_classes = (IsAuthenticated,)

    def post(self, request):
        serializer = DriverZoneEducationalMaterialSubmissionSerializer(
            data=request.data
        )
        serializer.is_valid(raise_exception=True)
        post = create_educational_material_submission(
            author=request.user,
            data=serializer.validated_data,
        )

        return Response(DriverZonePostSerializer(post).data, status=201)


class DriverZoneJobOfferSubmissionView(APIView):
    permission_classes = (IsAuthenticated,)

    def post(self, request):
        serializer = DriverZoneJobOfferSubmissionSerializer(data=request.data)
        serializer.is_valid(raise_exception=True)
        post = create_job_offer_submission(
            author=request.user,
            data=serializer.validated_data,
        )

        return Response(DriverZonePostSerializer(post).data, status=201)


class DriverZonePostKindListView(APIView):
    permission_classes = (IsAuthenticated,)

    def get(self, request):
        serializer = DriverZonePostKindListSerializer(
            {"items": get_driver_zone_kind_payload()}
        )
        return Response(serializer.data)


class DriverZonePostFilterOptionsView(APIView):
    permission_classes = (IsAuthenticated,)

    def get(self, request):
        serializer = DriverZonePostFilterOptionsSerializer(
            get_driver_zone_filter_options(kind=request.query_params.get("kind"))
        )
        return Response(serializer.data)
