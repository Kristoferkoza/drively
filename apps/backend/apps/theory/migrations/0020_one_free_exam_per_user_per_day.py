from django.conf import settings
from django.db import migrations, models


def keep_one_free_attempt_per_day(apps, schema_editor):
    """Sessions from before the flag all count as free; the earliest of a day stays the free one."""
    session_model = apps.get_model("theory", "ExamSession")
    free_sessions = (
        session_model.objects.filter(
            access_mode="user",
            free_attempt=True,
            user__isnull=False,
            started_local_date__isnull=False,
        )
        .order_by("user_id", "started_local_date", "started_at", "id")
        .values_list("id", "user_id", "started_local_date")
    )
    seen = set()
    later = []
    for session_id, user_id, day in free_sessions.iterator():
        if (user_id, day) in seen:
            later.append(session_id)
        else:
            seen.add((user_id, day))
    session_model.objects.filter(id__in=later).update(free_attempt=False)


class Migration(migrations.Migration):

    dependencies = [
        ("theory", "0019_exam_session_free_attempt"),
        migrations.swappable_dependency(settings.AUTH_USER_MODEL),
    ]

    operations = [
        # Only the flag on the extra sessions changes, so reversing has nothing to put back.
        migrations.RunPython(keep_one_free_attempt_per_day, migrations.RunPython.noop),
        migrations.AddConstraint(
            model_name="examsession",
            constraint=models.UniqueConstraint(
                condition=models.Q(("access_mode", "user"), ("free_attempt", True)),
                fields=("user", "started_local_date"),
                name="unique_user_free_theory_exam_per_day",
            ),
        ),
    ]
