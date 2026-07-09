import uuid

import django.core.validators
import django.db.models.deletion
import django.utils.timezone
from django.conf import settings
from django.db import migrations, models


class Migration(migrations.Migration):
    initial = True

    dependencies = [
        migrations.swappable_dependency(settings.AUTH_USER_MODEL),
    ]

    operations = [
        migrations.CreateModel(
            name="Question",
            fields=[
                (
                    "id",
                    models.BigAutoField(
                        auto_created=True, primary_key=True, serialize=False, verbose_name="ID"
                    ),
                ),
                ("external_id", models.SlugField(max_length=160, unique=True)),
                (
                    "scope",
                    models.CharField(
                        choices=[("basic", "Podstawowe"), ("specialist", "Specjalistyczne")],
                        max_length=20,
                    ),
                ),
                (
                    "points",
                    models.PositiveSmallIntegerField(
                        validators=[
                            django.core.validators.MinValueValidator(1),
                            django.core.validators.MaxValueValidator(3),
                        ]
                    ),
                ),
                ("text", models.TextField()),
                (
                    "correct_answer",
                    models.CharField(
                        choices=[
                            ("TAK", "Tak"),
                            ("NIE", "Nie"),
                            ("A", "A"),
                            ("B", "B"),
                            ("C", "C"),
                        ],
                        max_length=3,
                    ),
                ),
                ("explanation", models.TextField(blank=True)),
                ("is_active", models.BooleanField(default=True)),
                (
                    "media_type",
                    models.CharField(
                        blank=True, choices=[("image", "Obraz"), ("video", "Wideo")], max_length=20
                    ),
                ),
                ("media_url", models.URLField(blank=True)),
                ("media_mime_type", models.CharField(blank=True, max_length=120)),
                ("media_title", models.CharField(blank=True, max_length=255)),
                ("media_alt", models.CharField(blank=True, max_length=255)),
                ("created_at", models.DateTimeField(auto_now_add=True)),
                ("updated_at", models.DateTimeField(auto_now=True)),
            ],
            options={"ordering": ("scope", "-points", "external_id")},
        ),
        migrations.CreateModel(
            name="ExamSession",
            fields=[
                (
                    "id",
                    models.UUIDField(
                        default=uuid.uuid4, editable=False, primary_key=True, serialize=False
                    ),
                ),
                (
                    "status",
                    models.CharField(
                        choices=[
                            ("in-progress", "W trakcie"),
                            ("finished", "Zakończona"),
                            ("expired", "Przedawniona"),
                        ],
                        default="in-progress",
                        max_length=20,
                    ),
                ),
                ("started_at", models.DateTimeField(default=django.utils.timezone.now)),
                ("current_index", models.PositiveSmallIntegerField(default=0)),
                (
                    "current_question_started_at",
                    models.DateTimeField(default=django.utils.timezone.now),
                ),
                ("total_questions", models.PositiveSmallIntegerField(default=32)),
                ("total_seconds", models.PositiveIntegerField(default=1500)),
                ("pass_score", models.PositiveSmallIntegerField(default=68)),
                ("max_score", models.PositiveSmallIntegerField(default=74)),
                ("finished_at", models.DateTimeField(blank=True, null=True)),
                ("created_at", models.DateTimeField(auto_now_add=True)),
                ("updated_at", models.DateTimeField(auto_now=True)),
                (
                    "user",
                    models.ForeignKey(
                        on_delete=django.db.models.deletion.CASCADE,
                        related_name="theory_exam_sessions",
                        to=settings.AUTH_USER_MODEL,
                    ),
                ),
            ],
            options={"ordering": ("-created_at",)},
        ),
        migrations.CreateModel(
            name="QuestionOption",
            fields=[
                (
                    "id",
                    models.BigAutoField(
                        auto_created=True, primary_key=True, serialize=False, verbose_name="ID"
                    ),
                ),
                (
                    "key",
                    models.CharField(
                        choices=[
                            ("TAK", "Tak"),
                            ("NIE", "Nie"),
                            ("A", "A"),
                            ("B", "B"),
                            ("C", "C"),
                        ],
                        max_length=3,
                    ),
                ),
                ("label", models.CharField(max_length=500)),
                ("order", models.PositiveSmallIntegerField(default=0)),
                (
                    "question",
                    models.ForeignKey(
                        on_delete=django.db.models.deletion.CASCADE,
                        related_name="options",
                        to="theory.question",
                    ),
                ),
            ],
            options={"ordering": ("order", "key")},
        ),
        migrations.CreateModel(
            name="ExamSessionQuestion",
            fields=[
                (
                    "id",
                    models.UUIDField(
                        default=uuid.uuid4, editable=False, primary_key=True, serialize=False
                    ),
                ),
                ("order", models.PositiveSmallIntegerField()),
                ("read_seconds", models.PositiveSmallIntegerField(default=0)),
                ("answer_seconds", models.PositiveSmallIntegerField(default=50)),
                ("snapshot_external_id", models.CharField(max_length=160)),
                (
                    "snapshot_scope",
                    models.CharField(
                        choices=[("basic", "Podstawowe"), ("specialist", "Specjalistyczne")],
                        max_length=20,
                    ),
                ),
                (
                    "snapshot_points",
                    models.PositiveSmallIntegerField(
                        validators=[
                            django.core.validators.MinValueValidator(1),
                            django.core.validators.MaxValueValidator(3),
                        ]
                    ),
                ),
                ("snapshot_text", models.TextField()),
                ("snapshot_options", models.JSONField(default=list)),
                (
                    "snapshot_correct_answer",
                    models.CharField(
                        choices=[
                            ("TAK", "Tak"),
                            ("NIE", "Nie"),
                            ("A", "A"),
                            ("B", "B"),
                            ("C", "C"),
                        ],
                        max_length=3,
                    ),
                ),
                ("snapshot_explanation", models.TextField(blank=True)),
                ("snapshot_media", models.JSONField(blank=True, null=True)),
                ("created_at", models.DateTimeField(auto_now_add=True)),
                (
                    "question",
                    models.ForeignKey(
                        on_delete=django.db.models.deletion.PROTECT,
                        related_name="session_questions",
                        to="theory.question",
                    ),
                ),
                (
                    "session",
                    models.ForeignKey(
                        on_delete=django.db.models.deletion.CASCADE,
                        related_name="session_questions",
                        to="theory.examsession",
                    ),
                ),
            ],
            options={"ordering": ("order",)},
        ),
        migrations.CreateModel(
            name="ExamAnswer",
            fields=[
                (
                    "id",
                    models.BigAutoField(
                        auto_created=True, primary_key=True, serialize=False, verbose_name="ID"
                    ),
                ),
                (
                    "selected_answer",
                    models.CharField(
                        blank=True,
                        choices=[
                            ("TAK", "Tak"),
                            ("NIE", "Nie"),
                            ("A", "A"),
                            ("B", "B"),
                            ("C", "C"),
                        ],
                        max_length=3,
                        null=True,
                    ),
                ),
                ("is_correct", models.BooleanField(default=False)),
                ("awarded_points", models.PositiveSmallIntegerField(default=0)),
                ("timed_out", models.BooleanField(default=False)),
                ("answered_at", models.DateTimeField(default=django.utils.timezone.now)),
                (
                    "session",
                    models.ForeignKey(
                        on_delete=django.db.models.deletion.CASCADE,
                        related_name="answers",
                        to="theory.examsession",
                    ),
                ),
                (
                    "session_question",
                    models.OneToOneField(
                        on_delete=django.db.models.deletion.CASCADE,
                        related_name="answer",
                        to="theory.examsessionquestion",
                    ),
                ),
            ],
            options={"ordering": ("session_question__order",)},
        ),
        migrations.AddIndex(
            model_name="question",
            index=models.Index(
                fields=["scope", "points", "is_active"], name="theory_ques_scope_b0f389_idx"
            ),
        ),
        migrations.AddIndex(
            model_name="examsession",
            index=models.Index(fields=["user", "status"], name="theory_exam_user_id_744141_idx"),
        ),
        migrations.AddIndex(
            model_name="examsession",
            index=models.Index(fields=["started_at"], name="theory_exam_started_9c68e4_idx"),
        ),
        migrations.AddIndex(
            model_name="examanswer",
            index=models.Index(fields=["session"], name="theory_exam_session_b68f96_idx"),
        ),
        migrations.AddConstraint(
            model_name="questionoption",
            constraint=models.UniqueConstraint(
                fields=("question", "key"), name="unique_question_option_key"
            ),
        ),
        migrations.AddConstraint(
            model_name="examsessionquestion",
            constraint=models.UniqueConstraint(
                fields=("session", "order"), name="unique_session_question_order"
            ),
        ),
        migrations.AddConstraint(
            model_name="examsessionquestion",
            constraint=models.UniqueConstraint(
                fields=("session", "question"), name="unique_session_question_source"
            ),
        ),
    ]
