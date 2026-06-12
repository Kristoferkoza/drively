from django.db import transaction
from django.utils import timezone
from django.utils.text import slugify

from apps.driver_zone.choices import (
    DriverZoneEmployerVerificationStatus,
    DriverZonePostKind,
    DriverZonePostStatus,
    DriverZoneSubmissionModerationAction,
)
from apps.driver_zone.models import DriverZonePost, DriverZoneTag
from apps.driver_zone.services.notifications import notify_driver_zone_submission_decision
from apps.driver_zone.services.publication import validate_submission_limits
from apps.driver_zone.services.status_history import create_post_status_history_entry


def _normalize_tag_slug(value: str) -> str:
    return slugify(value.strip())


def get_submission_tags(tag_values: list[str]) -> list[DriverZoneTag]:
    slugs = [_normalize_tag_slug(value) for value in tag_values if value.strip()]
    if not slugs:
        return []

    return list(DriverZoneTag.objects.filter(slug__in=slugs))


@transaction.atomic
def create_educational_material_submission(*, author, data: dict) -> DriverZonePost:
    validate_submission_limits(
        author=author,
        kind=DriverZonePostKind.EDUCATIONAL_MATERIAL,
    )

    tags = get_submission_tags(data.get("tags", []))
    post = DriverZonePost.objects.create(
        kind=DriverZonePostKind.EDUCATIONAL_MATERIAL,
        status=DriverZonePostStatus.PENDING,
        title=data["title"],
        excerpt=data["excerpt"],
        content=data["content"],
        author=author,
        author_name=data.get("author_name", ""),
        organization_name=data.get("organization_name", ""),
        external_url=data.get("external_url", ""),
        city=data.get("city", ""),
        license_category=data.get("license_category", ""),
        material_type=data["material_type"],
        learning_category=data["learning_category"],
        course_stage=data["course_stage"],
        price_type=data["price_type"],
        material_difficulty_level=data["material_difficulty_level"],
        estimated_learning_minutes=data["estimated_learning_minutes"],
        learning_goal=data["learning_goal"],
        practice_tasks=data.get("practice_tasks", ""),
        recommended_after_problem=data.get("recommended_after_problem", ""),
        price_amount=data.get("price_amount"),
        price_currency=data.get("price_currency", ""),
        purchase_url=data.get("purchase_url", ""),
        is_drively_intermediated=data.get("is_drively_intermediated", False),
        commercial_label=data.get("commercial_label", ""),
        author_role=data.get("author_role", ""),
        author_city=data.get("author_city", ""),
        author_school_name=data.get("author_school_name", ""),
        author_url=data.get("author_url", ""),
        author_bio=data.get("author_bio", ""),
    )

    if tags:
        post.tags.set(tags)

    create_post_status_history_entry(
        post=post,
        new_status=DriverZonePostStatus.PENDING,
        actor=author,
        note="Zgłoszenie materiału trafiło do kolejki moderacji.",
    )

    return post


@transaction.atomic
def create_job_offer_submission(*, author, data: dict) -> DriverZonePost:
    validate_submission_limits(
        author=author,
        kind=DriverZonePostKind.JOB_OFFER,
    )

    tags = get_submission_tags(data.get("tags", []))
    post = DriverZonePost.objects.create(
        kind=DriverZonePostKind.JOB_OFFER,
        status=DriverZonePostStatus.PENDING,
        title=data["title"],
        excerpt=data["excerpt"],
        content=data["content"],
        author=author,
        organization_name=data["organization_name"],
        employer_verification_status=DriverZoneEmployerVerificationStatus.UNVERIFIED,
        employer_description=data.get("employer_description", ""),
        employer_website_url=data.get("employer_website_url", ""),
        external_url=data.get("external_url", ""),
        contact_email=data.get("contact_email", ""),
        contact_phone=data.get("contact_phone", ""),
        city=data["city"],
        license_category=data["license_category"],
        job_offer_type=data["job_offer_type"],
        job_contract_type=data["job_contract_type"],
        job_requirements=data["job_requirements"],
        job_responsibilities=data["job_responsibilities"],
        job_work_mode=data["job_work_mode"],
        job_work_system=data["job_work_system"],
        job_salary=data["job_salary"],
        job_salary_min=data.get("job_salary_min"),
        job_salary_max=data.get("job_salary_max"),
        job_benefits=data.get("job_benefits", ""),
        job_application_deadline=data.get("job_application_deadline"),
        is_remote_recruitment=data.get("is_remote_recruitment", False),
        job_experience_level=data["job_experience_level"],
    )

    if tags:
        post.tags.set(tags)

    create_post_status_history_entry(
        post=post,
        new_status=DriverZonePostStatus.PENDING,
        actor=author,
        note="Zgłoszenie oferty pracy trafiło do kolejki moderacji.",
    )

    return post


@transaction.atomic
def moderate_driver_zone_submission(
    *,
    moderator,
    post: DriverZonePost,
    action: str,
    rejection_reason: str = "",
    note: str = "",
) -> DriverZonePost:
    now = timezone.now()
    old_status = post.status
    if action == DriverZoneSubmissionModerationAction.PUBLISH:
        post.publish(reviewer=moderator)
        post.moderation_note = note
        post.rejection_reason = ""
        post.updated_at = now
        post.save(
            update_fields=(
                "status",
                "reviewed_by",
                "reviewed_at",
                "published_at",
                "expires_at",
                "moderation_note",
                "rejection_reason",
                "updated_at",
            )
        )
        create_post_status_history_entry(
            post=post,
            old_status=old_status,
            new_status=DriverZonePostStatus.PUBLISHED,
            actor=moderator,
            note=note,
        )
        notify_driver_zone_submission_decision(post=post)
        return post

    if action == DriverZoneSubmissionModerationAction.REQUEST_CHANGES:
        post.status = DriverZonePostStatus.CHANGES_REQUESTED
        post.reviewed_by = moderator
        post.reviewed_at = now
        post.moderation_note = note
        post.rejection_reason = ""
        post.updated_at = now
        post.save(
            update_fields=(
                "status",
                "reviewed_by",
                "reviewed_at",
                "moderation_note",
                "rejection_reason",
                "updated_at",
            )
        )
        create_post_status_history_entry(
            post=post,
            old_status=old_status,
            new_status=DriverZonePostStatus.CHANGES_REQUESTED,
            actor=moderator,
            note=note,
        )
        notify_driver_zone_submission_decision(post=post)
        return post

    if action == DriverZoneSubmissionModerationAction.REJECT:
        post.status = DriverZonePostStatus.REJECTED
        post.reviewed_by = moderator
        post.reviewed_at = now
        post.moderation_note = note
        post.rejection_reason = rejection_reason
        post.updated_at = now
        post.save(
            update_fields=(
                "status",
                "reviewed_by",
                "reviewed_at",
                "moderation_note",
                "rejection_reason",
                "updated_at",
            )
        )
        create_post_status_history_entry(
            post=post,
            old_status=old_status,
            new_status=DriverZonePostStatus.REJECTED,
            actor=moderator,
            note=note,
            rejection_reason=rejection_reason,
        )
        notify_driver_zone_submission_decision(post=post)
        return post

    raise ValueError("Unsupported driver zone submission moderation action.")
