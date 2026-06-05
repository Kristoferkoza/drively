import django.db.models.deletion
import django.utils.timezone
from django.conf import settings
from django.db import migrations, models


def copy_visibility_to_status(apps, schema_editor):
    SchoolReview = apps.get_model("schools", "SchoolReview")
    SchoolReview.objects.filter(is_public=True).update(status="PUBLIC")
    SchoolReview.objects.filter(is_public=False).update(status="HIDDEN")


def copy_status_to_visibility(apps, schema_editor):
    SchoolReview = apps.get_model("schools", "SchoolReview")
    SchoolReview.objects.update(is_public=False)
    SchoolReview.objects.filter(status="PUBLIC").update(is_public=True)


class Migration(migrations.Migration):

    dependencies = [
        migrations.swappable_dependency(settings.AUTH_USER_MODEL),
        ("schools", "0015_course_document_attachment"),
    ]

    operations = [
        migrations.AddField(
            model_name="schoolreview",
            name="author",
            field=models.ForeignKey(
                blank=True,
                null=True,
                on_delete=django.db.models.deletion.SET_NULL,
                related_name="school_reviews",
                to=settings.AUTH_USER_MODEL,
            ),
        ),
        migrations.AddField(
            model_name="schoolreview",
            name="enrollment",
            field=models.OneToOneField(
                blank=True,
                null=True,
                on_delete=django.db.models.deletion.CASCADE,
                related_name="review",
                to="schools.courseenrollment",
            ),
        ),
        migrations.AddField(
            model_name="schoolreview",
            name="status",
            field=models.CharField(
                choices=[
                    ("PENDING", "Oczekująca"),
                    ("PUBLIC", "Publiczna"),
                    ("HIDDEN", "Ukryta"),
                ],
                default="PUBLIC",
                max_length=20,
            ),
        ),
        migrations.RunPython(copy_visibility_to_status, copy_status_to_visibility),
        migrations.RemoveField(
            model_name="schoolreview",
            name="is_public",
        ),
        migrations.AlterField(
            model_name="schoolreview",
            name="date",
            field=models.DateField(default=django.utils.timezone.localdate),
        ),
        migrations.AddIndex(
            model_name="schoolreview",
            index=models.Index(fields=["school", "status"], name="schools_sch_school_2e9267_idx"),
        ),
        migrations.AddIndex(
            model_name="schoolreview",
            index=models.Index(fields=["author", "status"], name="schools_sch_author_c69730_idx"),
        ),
    ]
