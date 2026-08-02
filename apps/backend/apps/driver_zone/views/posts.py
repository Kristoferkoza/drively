from urllib.parse import urlparse

from django.shortcuts import redirect
from drf_spectacular.utils import extend_schema
from rest_framework.exceptions import NotFound
from rest_framework.permissions import AllowAny
from rest_framework.throttling import ScopedRateThrottle
from rest_framework.views import APIView

from apps.common.pagination import get_limit_query_param, get_offset_query_param
from apps.driver_zone.constants import PUBLIC_CONTENT_THROTTLE_SCOPE
from apps.driver_zone.selectors.posts import (
    DriverZonePostFilters,
    get_driver_zone_post_page,
    get_published_driver_zone_post_by_uuid,
)
from apps.driver_zone.services.analytics import (
    increment_driver_zone_post_cta_click,
    increment_driver_zone_post_view,
)

from ..serializers import DriverZonePostListResponseSerializer, DriverZonePostSerializer
from .helpers import (
    get_driver_zone_post_cta_url,
    serialize_driver_zone_post,
    serialize_driver_zone_posts,
)


@extend_schema(responses=DriverZonePostListResponseSerializer)
class DriverZonePostListView(APIView):
    # Open to anonymous readers since L26-DZ-04 (owner's ruling A3, 2026-08-01):
    # the content of the driver zone is what brings people in, so it is public
    # and indexable, while the personalisation on top of it stays behind the
    # login. The response degrades on its own - every per-user selector answers
    # an empty set for a visitor with no account - so a guest gets the articles
    # and none of the state.
    permission_classes = (AllowAny,)
    # `public_discovery` rather than the shared `anon` bucket: that budget was
    # sized for a whole site's reading through one server-rendering address
    # (SEC-10), which is exactly the traffic a public guide page produces.
    throttle_classes = (ScopedRateThrottle,)
    throttle_scope = PUBLIC_CONTENT_THROTTLE_SCOPE

    def get(self, request):
        offset = get_offset_query_param(request)
        limit = get_limit_query_param(request, default=12)
        page = get_driver_zone_post_page(
            filters=DriverZonePostFilters(
                kind=request.query_params.get("kind"),
                search=request.query_params.get("search", ""),
                license_category=request.query_params.get("licenseCategory", ""),
                content_freshness_status=request.query_params.get(
                    "contentFreshnessStatus",
                    "",
                ),
                tag=request.query_params.get("tag", ""),
                city=request.query_params.get("city", ""),
                material_type=request.query_params.get("materialType", ""),
                learning_category=request.query_params.get("learningCategory", ""),
                course_stage=request.query_params.get("courseStage", ""),
                price_type=request.query_params.get("priceType", ""),
                material_difficulty_level=request.query_params.get(
                    "materialDifficultyLevel",
                    "",
                ),
                material_duration_range=request.query_params.get(
                    "materialDurationRange",
                    "",
                ),
                author_verification_status=request.query_params.get(
                    "authorVerificationStatus",
                    "",
                ),
                published_at_range=request.query_params.get("publishedAtRange", ""),
                effective_from_range=request.query_params.get(
                    "effectiveFromRange",
                    "",
                ),
                last_verified_at_range=request.query_params.get(
                    "lastVerifiedAtRange",
                    "",
                ),
                legal_scope=request.query_params.get("legalScope", ""),
                legal_impact_level=request.query_params.get("legalImpactLevel", ""),
                legal_alert_only=request.query_params.get("legalAlertOnly") == "true",
                employer_verification_status=request.query_params.get(
                    "employerVerificationStatus",
                    "",
                ),
                job_offer_type=request.query_params.get("jobOfferType", ""),
                job_contract_type=request.query_params.get("jobContractType", ""),
                job_work_mode=request.query_params.get("jobWorkMode", ""),
                job_experience_level=request.query_params.get(
                    "jobExperienceLevel",
                    "",
                ),
                job_salary_range=request.query_params.get("jobSalaryRange", ""),
                sort=request.query_params.get("sort", ""),
                featured_only=request.query_params.get("featuredOnly") == "true",
            ),
            offset=offset,
            limit=limit,
        )
        return serialize_driver_zone_posts(
            request=request,
            posts=page.items,
            total_count=page.total_count,
        )


@extend_schema(responses=DriverZonePostSerializer)
class DriverZonePostDetailView(APIView):
    permission_classes = (AllowAny,)
    throttle_classes = (ScopedRateThrottle,)
    throttle_scope = PUBLIC_CONTENT_THROTTLE_SCOPE

    def get(self, request, post_uuid):
        post = get_published_driver_zone_post_by_uuid(post_uuid)

        if not post:
            raise NotFound()

        increment_driver_zone_post_view(post)

        return serialize_driver_zone_post(request=request, post=post)


@extend_schema(responses={302: None})
class DriverZonePostCtaRedirectView(APIView):
    # Public since L26-DZ-04 slice 2/3. The target is a public address the post
    # already names, and the click is counted the same way for everyone: a
    # source link that answers 401 turns a readable article into a dead end.
    permission_classes = (AllowAny,)
    throttle_classes = (ScopedRateThrottle,)
    throttle_scope = PUBLIC_CONTENT_THROTTLE_SCOPE

    def get(self, request, post_uuid):
        post = get_published_driver_zone_post_by_uuid(post_uuid)
        if not post:
            raise NotFound()

        target_url = get_driver_zone_post_cta_url(
            post,
            request.query_params.get("target", ""),
        )
        if not target_url:
            raise NotFound()

        parsed = urlparse(target_url)
        if parsed.scheme not in ("http", "https"):
            raise NotFound()

        increment_driver_zone_post_cta_click(post)

        return redirect(target_url)
