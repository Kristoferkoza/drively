from django.db import migrations, models

from apps.schools.models.utils import DEFAULT_SCHOOL_SLUG, polish_slugify


def backfill_school_slugs(apps, schema_editor):
    DrivingSchool = apps.get_model("schools", "DrivingSchool")
    seen: set[str] = set()
    for school in DrivingSchool.objects.order_by("pk").iterator():
        base = school.slug or polish_slugify(school.name) or DEFAULT_SCHOOL_SLUG
        candidate = base
        suffix = 2
        while candidate in seen:
            candidate = f"{base}-{suffix}"
            suffix += 1
        seen.add(candidate)
        if school.slug != candidate:
            school.slug = candidate
            school.save(update_fields=["slug"])


class Migration(migrations.Migration):
    dependencies = [
        ("schools", "0053_course_chat"),
    ]

    operations = [
        migrations.RunPython(backfill_school_slugs, migrations.RunPython.noop),
        migrations.AlterField(
            model_name="drivingschool",
            name="slug",
            field=models.SlugField(blank=True, max_length=255, unique=True),
        ),
    ]
