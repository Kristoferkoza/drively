from collections.abc import Sequence

from django.db.models import Prefetch
from django.shortcuts import get_object_or_404
from drf_spectacular.utils import extend_schema
from rest_framework import generics
from rest_framework.permissions import AllowAny
from rest_framework.response import Response
from rest_framework.throttling import BaseThrottle
from rest_framework.views import APIView

from apps.common.feature_flags import MarketplaceOnlyMixin
from apps.common.query_serializers import read_query
from apps.common.throttling import AtomicScopedRateThrottle

from ..selectors.common import get_findable_schools
from ..selectors.course_offers import active_course_offers
from ..selectors.public_search import (
    get_public_driving_school_detail_queryset,
    get_public_review_list_page,
    get_public_school_search_page,
)
from ..selectors.public_search.cities import get_public_city_index
from ..selectors.public_search.sitemap import get_public_sitemap_index
from ..selectors.school_services import get_public_course_addon_services
from ..serializers.public_search.course_offers import PublicCourseOfferDetailSerializer
from ..serializers.public_search.detail import PublicDrivingSchoolDetailSerializer
from ..serializers.public_search.list import (
    DrivingSchoolSearchResponseSerializer,
    PublicCitySerializer,
    PublicSitemapSerializer,
)
from ..serializers.public_search.reviews import PublicReviewListResponseSerializer
from ..serializers.queries import PublicReviewListQuerySerializer, PublicSchoolSearchQuerySerializer


class PublicDiscoveryThrottleMixin:
    """Reading the catalogue is its own budget, separate from every other anonymous action.

    The shared `anon` bucket let a scraper spend the quota the sign-up form drew from, and a signed in visitor reads the same catalogue so shares this one.
    """

    throttle_classes: Sequence[type[BaseThrottle]] = (AtomicScopedRateThrottle,)
    throttle_scope = "public_discovery"


@extend_schema(responses=DrivingSchoolSearchResponseSerializer)
class PublicDrivingSchoolSearchView(MarketplaceOnlyMixin, PublicDiscoveryThrottleMixin, APIView):
    permission_classes = (AllowAny,)

    def get(self, request):
        query = read_query(PublicSchoolSearchQuerySerializer, request)
        page = get_public_school_search_page(
            query_params=query,
            user=request.user,
            offset=query["offset"],
            limit=query["limit"],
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
        school = get_object_or_404(get_findable_schools(), uuid=school_uuid)
        query = read_query(PublicReviewListQuerySerializer, request)
        page = get_public_review_list_page(
            school=school,
            query_params=query,
            offset=query["offset"],
            limit=query["limit"],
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
                queryset=get_public_course_addon_services(),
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
