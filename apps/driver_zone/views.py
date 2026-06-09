from django.shortcuts import redirect

from rest_framework import status
from rest_framework.exceptions import NotFound
from rest_framework.permissions import IsAdminUser, IsAuthenticated
from rest_framework.response import Response
from rest_framework.views import APIView

from apps.common.pagination import get_limit_query_param, get_offset_query_param

from apps.driver_zone.choices import DriverZonePostKind
from apps.driver_zone.selectors.posts import (
    DriverZonePostFilters,
    get_completed_driver_zone_material_ids,
    get_completed_educational_material_page,
    get_driver_zone_filter_options,
    get_driver_zone_material_rating_values,
    get_driver_zone_post_page,
    get_pending_driver_zone_submission_for_moderation_by_uuid,
    get_pending_driver_zone_submission_page_for_moderation,
    get_published_driver_zone_post_by_uuid,
    get_reported_driver_zone_post_for_moderation_by_uuid,
    get_reported_driver_zone_post_ids,
    get_reported_driver_zone_post_page_for_moderation,
    get_saved_driver_zone_post_ids,
    get_saved_educational_material_page,
    get_saved_job_offer_page,
    get_user_driver_zone_submission_page,
)
from apps.driver_zone.selectors.stats import get_driver_zone_moderation_stats
from apps.driver_zone.serializers import (
    DriverZoneContentReportResponseSerializer,
    DriverZoneContentReportSerializer,
    DriverZoneEducationalMaterialRatingSerializer,
    DriverZoneEducationalMaterialSubmissionSerializer,
    DriverZoneJobOfferSubmissionSerializer,
    DriverZoneModerationQueueResponseSerializer,
    DriverZoneModerationStatsSerializer,
    DriverZoneModerationResolveSerializer,
    DriverZoneModerationSubmissionQueueResponseSerializer,
    DriverZoneSubmissionModerationResponseSerializer,
    DriverZoneSubmissionModerationSerializer,
    DriverZoneUserSubmissionQueueResponseSerializer,
    DriverZonePostFilterOptionsSerializer,
    DriverZonePostKindListSerializer,
    DriverZonePostListResponseSerializer,
    DriverZonePostSerializer,
    get_driver_zone_kind_payload,
)
from apps.driver_zone.services.analytics import (
    increment_driver_zone_post_cta_click,
    increment_driver_zone_post_view,
)
from apps.driver_zone.services.completed_materials import (
    complete_educational_material_for_user,
    remove_completed_educational_material_for_user,
)
from apps.driver_zone.services.content_reports import (
    report_driver_zone_post,
    resolve_driver_zone_post_reports,
)
from apps.driver_zone.services.material_ratings import (
    rate_educational_material_for_user,
    remove_educational_material_rating_for_user,
)
from apps.driver_zone.services.saved_job_offers import (
    remove_saved_job_offer_for_user,
    save_job_offer_for_user,
)
from apps.driver_zone.services.saved_materials import (
    remove_saved_educational_material_for_user,
    save_educational_material_for_user,
)
from apps.driver_zone.services.submissions import (
    create_educational_material_submission,
    create_job_offer_submission,
    moderate_driver_zone_submission,
)


def get_driver_zone_post_cta_url(post, target: str = "") -> str:
    if target == "external":
        return post.external_url

    if target == "purchase":
        return post.purchase_url

    if target == "source":
        return post.source_url

    if target == "employer":
        return post.employer_website_url

    if target == "author":
        return post.author_url

    if post.kind == DriverZonePostKind.EDUCATIONAL_MATERIAL:
        return post.purchase_url or post.external_url or post.author_url

    if post.kind == DriverZonePostKind.JOB_OFFER:
        return post.external_url or post.employer_website_url

    return post.source_url or post.external_url


def serialize_driver_zone_posts(*, request, posts, total_count):
    items = list(posts)
    saved_post_ids = get_saved_driver_zone_post_ids(user=request.user, posts=items)
    completed_post_ids = get_completed_driver_zone_material_ids(
        user=request.user,
        posts=items,
    )
    material_rating_values = get_driver_zone_material_rating_values(
        user=request.user,
        posts=items,
    )
    reported_post_ids = get_reported_driver_zone_post_ids(
        user=request.user,
        posts=items,
    )
    serializer = DriverZonePostListResponseSerializer(
        {
            "items": items,
            "totalCount": total_count,
        },
        context={
            "request": request,
            "saved_post_ids": saved_post_ids,
            "completed_post_ids": completed_post_ids,
            "material_rating_values": material_rating_values,
            "reported_post_ids": reported_post_ids,
        },
    )
    return Response(serializer.data)


def serialize_driver_zone_post(*, request, post, response_status=status.HTTP_200_OK):
    saved_post_ids = get_saved_driver_zone_post_ids(user=request.user, posts=[post])
    completed_post_ids = get_completed_driver_zone_material_ids(
        user=request.user,
        posts=[post],
    )
    material_rating_values = get_driver_zone_material_rating_values(
        user=request.user,
        posts=[post],
    )
    reported_post_ids = get_reported_driver_zone_post_ids(
        user=request.user,
        posts=[post],
    )
    serializer = DriverZonePostSerializer(
        post,
        context={
            "request": request,
            "saved_post_ids": saved_post_ids,
            "completed_post_ids": completed_post_ids,
            "material_rating_values": material_rating_values,
            "reported_post_ids": reported_post_ids,
        },
    )
    return Response(serializer.data, status=response_status)


def serialize_driver_zone_moderation_queue(*, posts, total_count):
    serializer = DriverZoneModerationQueueResponseSerializer(
        {
            "items": list(posts),
            "totalCount": total_count,
        }
    )
    return Response(serializer.data)


def serialize_driver_zone_submission_moderation_queue(*, posts, total_count):
    serializer = DriverZoneModerationSubmissionQueueResponseSerializer(
        {
            "items": list(posts),
            "totalCount": total_count,
        }
    )
    return Response(serializer.data)


def serialize_driver_zone_user_submission_queue(*, posts, total_count):
    serializer = DriverZoneUserSubmissionQueueResponseSerializer(
        {
            "items": list(posts),
            "totalCount": total_count,
        }
    )
    return Response(serializer.data)


def serialize_submission_moderation_result(post):
    serializer = DriverZoneSubmissionModerationResponseSerializer(
        {
            "uuid": post.uuid,
            "status": post.status,
            "statusLabel": post.get_status_display(),
            "rejectionReason": post.rejection_reason,
            "rejectionReasonLabel": (
                post.get_rejection_reason_display() if post.rejection_reason else ""
            ),
        }
    )
    return Response(serializer.data)


def get_published_educational_material_or_404(post_uuid):
    post = get_published_driver_zone_post_by_uuid(post_uuid)
    if not post or post.kind != DriverZonePostKind.EDUCATIONAL_MATERIAL:
        raise NotFound()

    return post


def get_published_job_offer_or_404(post_uuid):
    post = get_published_driver_zone_post_by_uuid(post_uuid)
    if not post or post.kind != DriverZonePostKind.JOB_OFFER:
        raise NotFound()

    return post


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


class DriverZonePostDetailView(APIView):
    permission_classes = (IsAuthenticated,)

    def get(self, request, post_uuid):
        post = get_published_driver_zone_post_by_uuid(post_uuid)

        if not post:
            raise NotFound()

        increment_driver_zone_post_view(post)

        return serialize_driver_zone_post(request=request, post=post)


class DriverZonePostCtaRedirectView(APIView):
    permission_classes = (IsAuthenticated,)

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

        increment_driver_zone_post_cta_click(post)

        return redirect(target_url)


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

        return serialize_driver_zone_post(
            request=request,
            post=post,
            response_status=status.HTTP_201_CREATED,
        )


class DriverZoneJobOfferSubmissionView(APIView):
    permission_classes = (IsAuthenticated,)

    def post(self, request):
        serializer = DriverZoneJobOfferSubmissionSerializer(data=request.data)
        serializer.is_valid(raise_exception=True)
        post = create_job_offer_submission(
            author=request.user,
            data=serializer.validated_data,
        )

        return serialize_driver_zone_post(
            request=request,
            post=post,
            response_status=status.HTTP_201_CREATED,
        )


class DriverZoneMySubmissionListView(APIView):
    permission_classes = (IsAuthenticated,)

    def get(self, request):
        offset = get_offset_query_param(request)
        limit = get_limit_query_param(request, default=12)
        page = get_user_driver_zone_submission_page(
            user=request.user,
            offset=offset,
            limit=limit,
        )
        return serialize_driver_zone_user_submission_queue(
            posts=page.items,
            total_count=page.total_count,
        )


class DriverZoneSavedEducationalMaterialListView(APIView):
    permission_classes = (IsAuthenticated,)

    def get(self, request):
        offset = get_offset_query_param(request)
        limit = get_limit_query_param(request, default=12)
        page = get_saved_educational_material_page(
            user=request.user,
            offset=offset,
            limit=limit,
        )
        return serialize_driver_zone_posts(
            request=request,
            posts=page.items,
            total_count=page.total_count,
        )


class DriverZoneSavedEducationalMaterialView(APIView):
    permission_classes = (IsAuthenticated,)

    def post(self, request, post_uuid):
        post = get_published_educational_material_or_404(post_uuid)
        save_educational_material_for_user(user=request.user, post=post)
        return serialize_driver_zone_post(request=request, post=post)

    def delete(self, request, post_uuid):
        post = get_published_educational_material_or_404(post_uuid)
        remove_saved_educational_material_for_user(user=request.user, post=post)
        return Response(status=status.HTTP_204_NO_CONTENT)


class DriverZoneCompletedEducationalMaterialListView(APIView):
    permission_classes = (IsAuthenticated,)

    def get(self, request):
        offset = get_offset_query_param(request)
        limit = get_limit_query_param(request, default=12)
        page = get_completed_educational_material_page(
            user=request.user,
            offset=offset,
            limit=limit,
        )
        return serialize_driver_zone_posts(
            request=request,
            posts=page.items,
            total_count=page.total_count,
        )


class DriverZoneCompletedEducationalMaterialView(APIView):
    permission_classes = (IsAuthenticated,)

    def post(self, request, post_uuid):
        post = get_published_educational_material_or_404(post_uuid)
        complete_educational_material_for_user(user=request.user, post=post)
        return serialize_driver_zone_post(request=request, post=post)

    def delete(self, request, post_uuid):
        post = get_published_educational_material_or_404(post_uuid)
        remove_completed_educational_material_for_user(user=request.user, post=post)
        return Response(status=status.HTTP_204_NO_CONTENT)


class DriverZoneEducationalMaterialRatingView(APIView):
    permission_classes = (IsAuthenticated,)

    def post(self, request, post_uuid):
        post = get_published_educational_material_or_404(post_uuid)
        serializer = DriverZoneEducationalMaterialRatingSerializer(data=request.data)
        serializer.is_valid(raise_exception=True)
        rate_educational_material_for_user(
            user=request.user,
            post=post,
            value=serializer.validated_data["value"],
        )
        return serialize_driver_zone_post(request=request, post=post)

    def delete(self, request, post_uuid):
        post = get_published_educational_material_or_404(post_uuid)
        remove_educational_material_rating_for_user(user=request.user, post=post)
        return serialize_driver_zone_post(request=request, post=post)


class DriverZoneSavedJobOfferListView(APIView):
    permission_classes = (IsAuthenticated,)

    def get(self, request):
        offset = get_offset_query_param(request)
        limit = get_limit_query_param(request, default=12)
        page = get_saved_job_offer_page(
            user=request.user,
            offset=offset,
            limit=limit,
        )
        return serialize_driver_zone_posts(
            request=request,
            posts=page.items,
            total_count=page.total_count,
        )


class DriverZoneSavedJobOfferView(APIView):
    permission_classes = (IsAuthenticated,)

    def post(self, request, post_uuid):
        post = get_published_job_offer_or_404(post_uuid)
        save_job_offer_for_user(user=request.user, post=post)
        return serialize_driver_zone_post(request=request, post=post)

    def delete(self, request, post_uuid):
        post = get_published_job_offer_or_404(post_uuid)
        remove_saved_job_offer_for_user(user=request.user, post=post)
        return Response(status=status.HTTP_204_NO_CONTENT)


class DriverZoneContentReportView(APIView):
    permission_classes = (IsAuthenticated,)

    def post(self, request, post_uuid):
        post = get_published_driver_zone_post_by_uuid(post_uuid)
        if not post:
            raise NotFound()

        serializer = DriverZoneContentReportSerializer(data=request.data)
        serializer.is_valid(raise_exception=True)
        result = report_driver_zone_post(
            user=request.user,
            post=post,
            reason=serializer.validated_data["reason"],
            note=serializer.validated_data.get("note", ""),
        )
        response_serializer = DriverZoneContentReportResponseSerializer(
            {
                "isReportedByMe": True,
                "reportCount": result.report_count,
                "wasAutoHidden": result.was_auto_hidden,
            }
        )
        return Response(response_serializer.data, status=status.HTTP_201_CREATED)


class DriverZoneModerationStatsView(APIView):
    permission_classes = (IsAdminUser,)

    def get(self, request):
        serializer = DriverZoneModerationStatsSerializer(
            get_driver_zone_moderation_stats()
        )
        return Response(serializer.data)


class DriverZoneModerationReportQueueView(APIView):
    permission_classes = (IsAdminUser,)

    def get(self, request):
        offset = get_offset_query_param(request)
        limit = get_limit_query_param(request, default=12)
        page = get_reported_driver_zone_post_page_for_moderation(
            offset=offset,
            limit=limit,
        )
        return serialize_driver_zone_moderation_queue(
            posts=page.items,
            total_count=page.total_count,
        )


class DriverZoneModerationResolveReportsView(APIView):
    permission_classes = (IsAdminUser,)

    def post(self, request, post_uuid):
        post = get_reported_driver_zone_post_for_moderation_by_uuid(post_uuid)
        if not post:
            raise NotFound()

        serializer = DriverZoneModerationResolveSerializer(data=request.data)
        serializer.is_valid(raise_exception=True)
        result = resolve_driver_zone_post_reports(
            moderator=request.user,
            post=post,
            action=serializer.validated_data["action"],
            note=serializer.validated_data.get("note", ""),
        )

        return Response(
            {
                "uuid": str(result.post.uuid),
                "status": result.post.status,
                "statusLabel": result.post.get_status_display(),
                "resolvedCount": result.resolved_count,
            }
        )


class DriverZoneModerationSubmissionQueueView(APIView):
    permission_classes = (IsAdminUser,)

    def get(self, request):
        offset = get_offset_query_param(request)
        limit = get_limit_query_param(request, default=12)
        page = get_pending_driver_zone_submission_page_for_moderation(
            offset=offset,
            limit=limit,
        )
        return serialize_driver_zone_submission_moderation_queue(
            posts=page.items,
            total_count=page.total_count,
        )


class DriverZoneModerationResolveSubmissionView(APIView):
    permission_classes = (IsAdminUser,)

    def post(self, request, post_uuid):
        post = get_pending_driver_zone_submission_for_moderation_by_uuid(post_uuid)
        if not post:
            raise NotFound()

        serializer = DriverZoneSubmissionModerationSerializer(data=request.data)
        serializer.is_valid(raise_exception=True)
        result = moderate_driver_zone_submission(
            moderator=request.user,
            post=post,
            action=serializer.validated_data["action"],
            rejection_reason=serializer.validated_data.get("rejection_reason", ""),
            note=serializer.validated_data.get("note", ""),
        )
        return serialize_submission_moderation_result(result)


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
