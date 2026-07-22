from django.db import migrations, models


def backfill_marketplace_source(apps, schema_editor):
    """Existing enrollments that came from a paid Drively checkout.

    The key is deterministic rather than a guess: ``CoursePayment`` is created
    only on the checkout path and holds a one-to-one to the enrollment, so an
    enrollment with a payment row is a marketplace match. Everything else is the
    school's own channel, which is the column default, so only the marketplace
    side needs writing.

    Safe before launch: no real users and a resettable seed.
    """
    CourseEnrollment = apps.get_model("schools", "CourseEnrollment")
    CourseEnrollment.objects.filter(payment__isnull=False).update(source="MARKETPLACE")


def restore_school_direct_source(apps, schema_editor):
    """Reverse of the backfill.

    Reversing this migration drops the column immediately afterwards, so the
    honest reverse is to put every row back on the default rather than pretend
    the previous values were recoverable.
    """
    CourseEnrollment = apps.get_model("schools", "CourseEnrollment")
    CourseEnrollment.objects.update(source="SCHOOL_DIRECT")


class Migration(migrations.Migration):

    dependencies = [
        ("schools", "0075_school_join_code_enabled"),
    ]

    operations = [
        migrations.AddField(
            model_name="courseenrollment",
            name="source",
            field=models.CharField(
                choices=[
                    ("MARKETPLACE", "Marketplace Drively"),
                    ("SCHOOL_DIRECT", "Kanał własny szkoły"),
                    ("IMPORT", "Import"),
                ],
                db_index=True,
                default="SCHOOL_DIRECT",
                max_length=20,
            ),
        ),
        migrations.RunPython(backfill_marketplace_source, restore_school_direct_source),
    ]
