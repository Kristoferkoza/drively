from django.db import migrations, models


def freeze_closed_pkk(apps, schema_editor):
    """Freezes the PKK state for courses closed earlier, which row level security has hidden from them since."""
    Enrollment = apps.get_model("schools", "CourseEnrollment")
    closed = (
        Enrollment.objects.using(schema_editor.connection.alias)
        .filter(closed_at__isnull=False, requirement_status__candidate_profile__isnull=False)
        .select_related("requirement_status__candidate_profile")
    )
    for enrollment in closed:
        profile = enrollment.requirement_status.candidate_profile
        enrollment.closed_pkk_number = profile.pkk_number
        # The dates of a borrow another school holds now are not this course's.
        if profile.blocked_by_school_id in (None, enrollment.school_id):
            enrollment.closed_pkk_downloaded_at = profile.blocked_at
            enrollment.closed_pkk_returned_at = profile.released_at
        enrollment.save(
            update_fields=[
                "closed_pkk_number",
                "closed_pkk_downloaded_at",
                "closed_pkk_returned_at",
            ]
        )


class Migration(migrations.Migration):

    dependencies = [
        ("schools", "0137_trainingcompletioncertificate_issued_details"),
    ]

    operations = [
        migrations.AddField(
            model_name="courseenrollment",
            name="closed_pkk_downloaded_at",
            field=models.DateTimeField(blank=True, null=True),
        ),
        migrations.AddField(
            model_name="courseenrollment",
            name="closed_pkk_number",
            field=models.CharField(blank=True, max_length=32),
        ),
        migrations.AddField(
            model_name="courseenrollment",
            name="closed_pkk_returned_at",
            field=models.DateTimeField(blank=True, null=True),
        ),
        # Reversing drops the columns, so there is nothing to undo first.
        migrations.RunPython(freeze_closed_pkk, migrations.RunPython.noop),
    ]
