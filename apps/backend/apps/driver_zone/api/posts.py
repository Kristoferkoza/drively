from drf_spectacular.utils import extend_schema, extend_schema_view
from rest_framework.exceptions import NotFound
from rest_framework.permissions import AllowAny
from rest_framework.views import APIView

from apps.common.query_serializers import read_query
from apps.common.throttling import AtomicScopedRateThrottle
from apps.driver_zone.constants import PUBLIC_CONTENT_THROTTLE_SCOPE
from apps.driver_zone.selectors.posts import (
    DriverZonePostFilters,
    get_driver_zone_post_page,
    get_published_driver_zone_post_by_uuid,
)
from apps.driver_zone.services.analytics import increment_driver_zone_post_view

from ..serializers import DriverZonePostListResponseSerializer, DriverZonePostSerializer
from ..serializers.queries import DriverZonePostListQuerySerializer
from .helpers import serialize_driver_zone_post, serialize_driver_zone_posts


@extend_schema_view(
    get=extend_schema(
        operation_id="v1_driver_zone_posts_list", responses=DriverZonePostListResponseSerializer
    )
)
class DriverZonePostListView(APIView):
    # Open to anonymous readers, the content being what brings people in, with
    # the personalisation behind the login: every per-user selector answers an
    # empty set for a visitor, so a guest gets the articles and none of the state.
    permission_classes = (AllowAny,)
    # `public_discovery` rather than the shared `anon` bucket: that budget was
    # sized for a whole site's reading through one server-rendering address,
    # which is exactly the traffic a public guide page produces.
    throttle_classes = (AtomicScopedRateThrottle,)
    throttle_scope = PUBLIC_CONTENT_THROTTLE_SCOPE

    def get(self, request):
        query = read_query(DriverZonePostListQuerySerializer, request)
        page = get_driver_zone_post_page(
            filters=DriverZonePostFilters(
                kind=query.get("kind"),
                search=query.get("search") or "",
                license_category=query.get("licenseCategory") or "",
                content_freshness_status=query.get("contentFreshnessStatus") or "",
                tag=query.get("tag") or "",
                city=query.get("city") or "",
                material_type=query.get("materialType") or "",
                learning_category=query.get("learningCategory") or "",
                course_stage=query.get("courseStage") or "",
                material_difficulty_level=query.get("materialDifficultyLevel") or "",
                material_duration_range=query.get("materialDurationRange") or "",
                author_verification_status=query.get("authorVerificationStatus") or "",
                published_at_range=query.get("publishedAtRange") or "",
                effective_from_range=query.get("effectiveFromRange") or "",
                last_verified_at_range=query.get("lastVerifiedAtRange") or "",
                legal_scope=query.get("legalScope") or "",
                legal_impact_level=query.get("legalImpactLevel") or "",
                legal_alert_only=query["legalAlertOnly"],
                sort=query.get("sort") or "",
                featured_only=query["featuredOnly"],
            ),
            offset=query["offset"],
            limit=query["limit"],
        )
        return serialize_driver_zone_posts(
            request=request,
            posts=page.items,
            total_count=page.total_count,
        )


@extend_schema(responses=DriverZonePostSerializer)
class DriverZonePostDetailView(APIView):
    permission_classes = (AllowAny,)
    throttle_classes = (AtomicScopedRateThrottle,)
    throttle_scope = PUBLIC_CONTENT_THROTTLE_SCOPE

    def get(self, request, post_uuid):
        post = get_published_driver_zone_post_by_uuid(post_uuid)

        if not post:
            raise NotFound(code="post_not_found")

        increment_driver_zone_post_view(post)

        return serialize_driver_zone_post(request=request, post=post)
