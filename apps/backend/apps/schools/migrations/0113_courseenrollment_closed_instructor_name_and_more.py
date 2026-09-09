from django.db import migrations, models


def backfill_closed_entries(apps, schema_editor):
    """QA-WEB-077: give a course closed before today the snapshot too.

    A closing enrollment now freezes its ordinal, the trainee's name and
    birth date, and the instructor's name and record number. A course closed
    before this shipped never took that snapshot, so this copies today's
    live values in one last time - the best a migration can do, since
    whatever the row actually looked like on its real closing date already
    drifted away and is not recoverable. From here on the snapshot holds;
    this only stops the drift, it does not undo the drift that already
    happened before today.

    The ordinal counts within (school, start year) across every enrollment
    that started that year, open or closed, the same rule the live register
    still applies to whatever has not closed yet.
    """
    CourseEnrollment = apps.get_model("schools", "CourseEnrollment")

    counters = {}
    ordinal_by_id = {}
    dated = CourseEnrollment.objects.exclude(started_at__isnull=True).order_by(
        "started_at", "created_at", "id"
    )
    for enrollment in dated.only("id", "school_id", "started_at"):
        key = (enrollment.school_id, enrollment.started_at.year)
        counters[key] = counters.get(key, 0) + 1
        ordinal_by_id[enrollment.id] = counters[key]

    closed = CourseEnrollment.objects.filter(closed_at__isnull=False).select_related(
        "user", "assigned_instructor__user"
    )
    updated = []
    for enrollment in closed:
        changed = False
        if enrollment.closed_ordinal is None and enrollment.id in ordinal_by_id:
            enrollment.closed_ordinal = ordinal_by_id[enrollment.id]
            changed = True
        if not enrollment.student_name:
            user = enrollment.user
            full_name = f"{user.first_name} {user.last_name}".strip()
            enrollment.student_name = full_name or user.email
            enrollment.student_birth_date = user.birth_date
            changed = True
        if not enrollment.closed_instructor_name:
            instructor = enrollment.assigned_instructor
            if instructor is not None:
                enrollment.closed_instructor_name = (
                    f"{instructor.user.first_name} {instructor.user.last_name}".strip()
                )
                enrollment.closed_instructor_record_number = instructor.instructor_record_number
            else:
                enrollment.closed_instructor_name = enrollment.instructor_name
            changed = True
        if changed:
            updated.append(enrollment)

    CourseEnrollment.objects.bulk_update(
        updated,
        [
            "closed_ordinal",
            "student_name",
            "student_birth_date",
            "closed_instructor_name",
            "closed_instructor_record_number",
        ],
    )


def noop_reverse(apps, schema_editor):
    """No record of the pre-freeze drift exists to restore."""


class Migration(migrations.Migration):

    dependencies = [
        ("schools", "0112_schoolstaffmembershipaudit_uuid"),
    ]

    operations = [
        migrations.AddField(
            model_name="courseenrollment",
            name="closed_instructor_name",
            field=models.CharField(blank=True, max_length=255),
        ),
        migrations.AddField(
            model_name="courseenrollment",
            name="closed_instructor_record_number",
            field=models.CharField(blank=True, max_length=64),
        ),
        migrations.AddField(
            model_name="courseenrollment",
            name="closed_ordinal",
            field=models.PositiveIntegerField(blank=True, null=True),
        ),
        migrations.RunPython(backfill_closed_entries, noop_reverse),
    ]
