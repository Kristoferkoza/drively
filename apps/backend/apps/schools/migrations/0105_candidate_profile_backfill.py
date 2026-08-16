"""Carry the PKK number from the course to the person it belongs to.

Every requirement status holding a number gets a profile for its learner and
category. Where two courses claimed different numbers for the same pair, the
newest wins and the other is logged: a discrepancy that disappears quietly is
worse than one somebody has to look at.
"""

import logging

from django.db import migrations

logger = logging.getLogger(__name__)


def forwards(apps, schema_editor):
    CourseRequirementStatus = apps.get_model("schools", "CourseRequirementStatus")
    CandidateProfile = apps.get_model("schools", "CandidateProfile")

    rows = (
        CourseRequirementStatus.objects.exclude(pkk_number="")
        .select_related("enrollment")
        .order_by("updated_at")
    )

    for row in rows:
        enrollment = row.enrollment
        profile, created = CandidateProfile.objects.get_or_create(
            user_id=enrollment.user_id,
            category=enrollment.category,
            defaults={
                "pkk_number": row.pkk_number,
                # A number exists, so the profile is past AWAITING. issued_at
                # stays null: today's data does not carry the office's date and
                # inventing one would be worse than leaving it empty.
                "status": "AVAILABLE",
            },
        )

        if not created and profile.pkk_number != row.pkk_number:
            logger.warning(
                "candidate profile %s kept its number; requirement status %s "
                "carried a different one",
                profile.pk,
                row.pk,
            )

        if row.pkk_downloaded_at and not row.pkk_returned_at:
            profile.status = "BLOCKED"
            profile.blocked_by_school_id = enrollment.school_id
            profile.blocked_at = row.pkk_downloaded_at
        elif row.pkk_returned_at:
            profile.released_at = row.pkk_returned_at

        profile.save()

        row.candidate_profile = profile
        row.save(update_fields=("candidate_profile",))


def backwards(apps, schema_editor):
    """Copy the numbers back, so the removal that follows stays reversible."""
    CourseRequirementStatus = apps.get_model("schools", "CourseRequirementStatus")

    rows = CourseRequirementStatus.objects.exclude(candidate_profile__isnull=True).select_related(
        "candidate_profile"
    )

    for row in rows:
        profile = row.candidate_profile
        row.pkk_number = profile.pkk_number
        row.pkk_downloaded_at = profile.blocked_at
        row.pkk_returned_at = profile.released_at
        row.save(update_fields=("pkk_number", "pkk_downloaded_at", "pkk_returned_at"))


class Migration(migrations.Migration):
    dependencies = [
        ("schools", "0104_requirement_status_candidate_profile"),
    ]

    operations = [migrations.RunPython(forwards, backwards)]
