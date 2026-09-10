from django.db.models import Prefetch
from django.shortcuts import get_object_or_404
from drf_spectacular.utils import extend_schema
from rest_framework import generics
from rest_framework.permissions import AllowAny
from rest_framework.response import Response
from rest_framework.views import APIView

from apps.common.feature_flags import MarketplaceOnlyMixin
from apps.common.pagination import get_limit_query_param, get_offset_query_param
from apps.common.throttling import AtomicScopedRateThrottle

from ..models import DrivingSchool, SchoolService
from ..selectors.course_offers import active_course_offers
from ..selectors.public_search import (
    get_public_driving_school_detail_queryset,
    get_public_review_list_page,
    get_public_school_search_page,
)
from ..selectors.public_search.cities import get_public_city_index
from ..selectors.public_search.sitemap import get_public_sitemap_index
from ..serializers.public_search.course_offers import PublicCourseOfferDetailSerializer
from ..serializers.public_search.detail import PublicDrivingSchoolDetailSerializer
from ..serializers.public_search.list import (
    DrivingSchoolSearchResponseSerializer,
    PublicCitySerializer,
    PublicSitemapSerializer,
)
from ..serializers.public_search.reviews import PublicReviewListResponseSerializer


class PublicDiscoveryThrottleMixin:
    """Reading the catalogue is its own budget, separate from every other
    anonymous action.

    Sharing the `anon` bucket meant that one visitor browsing schools spent the
    quota that the sign-up form, the guest exam and the inquiry form also drew
    from, and that a scraper closed the shop for real people. Scoping it here
    also replaces the default anon/user pair on these views on purpose: a signed
    in visitor reads the same catalogue and belongs in the same budget.
    """

    throttle_classes = (AtomicScopedRateThrottle,)
    throttle_scope = "public_discovery"


@extend_schema(responses=DrivingSchoolSearchResponseSerializer)
class PublicDrivingSchoolSearchView(MarketplaceOnlyMixin, PublicDiscoveryThrottleMixin, APIView):
    permission_classes = (AllowAny,)

    def get(self, request):
        offset = get_offset_query_param(request)
        limit = get_limit_query_param(request)
        page = get_public_school_search_page(
            query_params=request.query_params,
            user=request.user,
            offset=offset,
            limit=limit,
        )
        serializer = DrivingSchoolSearchResponseSerializer(
            {
                "items": page.items,
                "totalCount": page.total_count,
                "location_widened": page.location_widened,
            },
            context={"request": request},
        )
        return Response(serializer.data)


class PublicDrivingSchoolDetailView(
    MarketplaceOnlyMixin, PublicDiscoveryThrottleMixin, generics.RetrieveAPIView
):
    permission_classes = (AllowAny,)
    serializer_class = PublicDrivingSchoolDetailSerializer
    lookup_field = "uuid"
    lookup_url_kwarg = "school_uuid"

    def get_queryset(self):
        return get_public_driving_school_detail_queryset()


class PublicDrivingSchoolBySlugView(
    MarketplaceOnlyMixin, PublicDiscoveryThrottleMixin, generics.RetrieveAPIView
):
    permission_classes = (AllowAny,)
    serializer_class = PublicDrivingSchoolDetailSerializer
    lookup_field = "slug"
    lookup_url_kwarg = "school_slug"

    def get_queryset(self):
        return get_public_driving_school_detail_queryset()


@extend_schema(responses=PublicReviewListResponseSerializer)
class PublicDrivingSchoolReviewListView(
    MarketplaceOnlyMixin, PublicDiscoveryThrottleMixin, APIView
):
    permission_classes = (AllowAny,)

    def get(self, request, school_uuid):
        school = get_object_or_404(DrivingSchool, uuid=school_uuid, is_active=True)
        offset = get_offset_query_param(request)
        limit = get_limit_query_param(request)
        page = get_public_review_list_page(
            school=school,
            query_params=request.query_params,
            offset=offset,
            limit=limit,
        )

        serializer = PublicReviewListResponseSerializer(
            {
                "items": page.items,
                "totalCount": page.total_count,
                "summary": page.summary,
            }
        )
        return Response(serializer.data)


class PublicCourseOfferDetailView(
    MarketplaceOnlyMixin, PublicDiscoveryThrottleMixin, generics.RetrieveAPIView
):
    permission_classes = (AllowAny,)
    serializer_class = PublicCourseOfferDetailSerializer
    lookup_field = "uuid"
    lookup_url_kwarg = "course_uuid"

    def get_queryset(self):
        return active_course_offers().prefetch_related(
            Prefetch(
                "school__services",
                queryset=SchoolService.objects.filter(
                    is_active=True,
                    available_as_course_addon=True,
                )
                .prefetch_related("categories")
                .order_by("sort_order", "name"),
                to_attr="prefetched_public_course_addon_services",
            ),
        )

    def get_serializer_context(self):
        context = super().get_serializer_context()
        context["request"] = self.request
        return context


@extend_schema(responses=PublicCitySerializer(many=True))
class PublicCityListView(MarketplaceOnlyMixin, PublicDiscoveryThrottleMixin, APIView):
    permission_classes = (AllowAny,)

    def get(self, request):
        return Response(get_public_city_index())


@extend_schema(responses=PublicSitemapSerializer)
class PublicSitemapView(MarketplaceOnlyMixin, PublicDiscoveryThrottleMixin, APIView):
    permission_classes = (AllowAny,)

    def get(self, request):
        return Response(get_public_sitemap_index())
