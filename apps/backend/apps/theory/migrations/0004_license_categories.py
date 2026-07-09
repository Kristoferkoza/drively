import django.db.models.deletion
from django.db import migrations, models

LICENSE_CATEGORIES = (
    {"code": "AM", "name": "Kategoria AM", "order": 1},
    {"code": "A1", "name": "Kategoria A1", "order": 2},
    {"code": "A2", "name": "Kategoria A2", "order": 3},
    {"code": "A", "name": "Kategoria A", "order": 4},
    {"code": "B1", "name": "Kategoria B1", "order": 5},
    {"code": "B", "name": "Kategoria B", "order": 6},
    {"code": "C1", "name": "Kategoria C1", "order": 7},
    {"code": "C", "name": "Kategoria C", "order": 8},
    {"code": "D1", "name": "Kategoria D1", "order": 9},
    {"code": "D", "name": "Kategoria D", "order": 10},
    {"code": "T", "name": "Kategoria T", "order": 11},
    {"code": "PT", "name": "Pozwolenie na tramwaj", "order": 12},
)


def seed_license_categories(apps, schema_editor):
    LicenseCategory = apps.get_model("theory", "LicenseCategory")
    for category in LICENSE_CATEGORIES:
        LicenseCategory.objects.update_or_create(
            code=category["code"],
            defaults={
                "name": category["name"],
                "order": category["order"],
                "is_active": True,
            },
        )


def assign_existing_questions_to_default_category(apps, schema_editor):
    Question = apps.get_model("theory", "Question")
    QuestionLicenseCategory = apps.get_model("theory", "QuestionLicenseCategory")
    LicenseCategory = apps.get_model("theory", "LicenseCategory")
    default_category = LicenseCategory.objects.get(code="B")

    links = [
        QuestionLicenseCategory(
            question_id=question_id,
            license_category_id=default_category.code,
        )
        for question_id in Question.objects.values_list("id", flat=True)
    ]
    QuestionLicenseCategory.objects.bulk_create(links, ignore_conflicts=True)


class Migration(migrations.Migration):
    dependencies = [
        (
            "theory",
            "0003_rename_theory_exam_session_b68f96_idx_theory_exam_session_5ffa6d_idx_and_more",
        ),
    ]

    operations = [
        migrations.CreateModel(
            name="LicenseCategory",
            fields=[
                ("code", models.CharField(max_length=10, primary_key=True, serialize=False)),
                ("name", models.CharField(max_length=80)),
                ("order", models.PositiveSmallIntegerField(default=0)),
                ("is_active", models.BooleanField(default=True)),
                ("created_at", models.DateTimeField(auto_now_add=True)),
                ("updated_at", models.DateTimeField(auto_now=True)),
            ],
            options={
                "verbose_name": "Driving license category",
                "verbose_name_plural": "Driving license categories",
                "ordering": ("order", "code"),
            },
        ),
        migrations.RunPython(seed_license_categories, migrations.RunPython.noop),
        migrations.CreateModel(
            name="QuestionLicenseCategory",
            fields=[
                (
                    "id",
                    models.BigAutoField(
                        auto_created=True, primary_key=True, serialize=False, verbose_name="ID"
                    ),
                ),
                ("created_at", models.DateTimeField(auto_now_add=True)),
                (
                    "license_category",
                    models.ForeignKey(
                        on_delete=django.db.models.deletion.PROTECT,
                        related_name="question_links",
                        to="theory.licensecategory",
                    ),
                ),
                (
                    "question",
                    models.ForeignKey(
                        on_delete=django.db.models.deletion.CASCADE,
                        related_name="license_category_links",
                        to="theory.question",
                    ),
                ),
            ],
        ),
        migrations.AddField(
            model_name="question",
            name="license_categories",
            field=models.ManyToManyField(
                blank=True,
                related_name="questions",
                through="theory.QuestionLicenseCategory",
                to="theory.licensecategory",
            ),
        ),
        migrations.AddField(
            model_name="examsession",
            name="license_category",
            field=models.ForeignKey(
                default="B",
                on_delete=django.db.models.deletion.PROTECT,
                related_name="exam_sessions",
                to="theory.licensecategory",
            ),
        ),
        migrations.RunPython(
            assign_existing_questions_to_default_category, migrations.RunPython.noop
        ),
        migrations.AddConstraint(
            model_name="questionlicensecategory",
            constraint=models.UniqueConstraint(
                fields=("question", "license_category"),
                name="unique_question_license_category",
            ),
        ),
        migrations.AddIndex(
            model_name="questionlicensecategory",
            index=models.Index(
                fields=["license_category", "question"],
                name="theory_ques_license__9c34a9_idx",
            ),
        ),
        migrations.AddIndex(
            model_name="examsession",
            index=models.Index(
                fields=["license_category", "status"],
                name="theory_exam_license__f4f21e_idx",
            ),
        ),
    ]
