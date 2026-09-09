import django.core.validators
from django.db import migrations, models


class Migration(migrations.Migration):

    dependencies = [
        ("theory", "0012_backfill_question_media_url"),
    ]

    operations = [
        migrations.CreateModel(
            name="QuestionCatalogRelease",
            fields=[
                (
                    "id",
                    models.BigAutoField(
                        auto_created=True, primary_key=True, serialize=False, verbose_name="ID"
                    ),
                ),
                (
                    "version",
                    models.CharField(
                        max_length=20,
                        unique=True,
                        validators=[
                            django.core.validators.RegexValidator(
                                "^\\d{4}-\\d{2}$",
                                message="Wersja katalogu ma format RRRR-MM, na przykład 2026-07.",
                            )
                        ],
                    ),
                ),
                ("source_file_name", models.CharField(blank=True, max_length=255)),
                (
                    "status",
                    models.CharField(
                        choices=[
                            ("draft", "Szkic"),
                            ("published", "Opublikowane"),
                            ("superseded", "Zastąpione"),
                        ],
                        default="draft",
                        max_length=20,
                    ),
                ),
                ("question_count", models.PositiveIntegerField(default=0)),
                ("text_bundle_bytes", models.JSONField(blank=True, default=dict)),
                ("notes", models.TextField(blank=True)),
                ("published_at", models.DateTimeField(blank=True, null=True)),
                ("created_at", models.DateTimeField(auto_now_add=True)),
                ("updated_at", models.DateTimeField(auto_now=True)),
            ],
            options={
                "verbose_name": "Question catalog release",
                "verbose_name_plural": "Question catalog releases",
                "ordering": ("-published_at", "-version"),
            },
        ),
        migrations.AddField(
            model_name="question",
            name="content_hash",
            field=models.CharField(blank=True, db_index=True, max_length=32),
        ),
    ]
