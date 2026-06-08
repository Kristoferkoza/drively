import django.db.models.deletion
import django.utils.timezone
from django.conf import settings
from django.db import migrations, models


class Migration(migrations.Migration):

    dependencies = [
        ("theory", "0001_initial"),
        migrations.swappable_dependency(settings.AUTH_USER_MODEL),
    ]

    operations = [
        migrations.CreateModel(
            name="TheoryPracticeAnswer",
            fields=[
                (
                    "id",
                    models.BigAutoField(
                        auto_created=True,
                        primary_key=True,
                        serialize=False,
                        verbose_name="ID",
                    ),
                ),
                (
                    "selected_answer",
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
                ("is_correct", models.BooleanField(default=False)),
                ("answered_at", models.DateTimeField(default=django.utils.timezone.now)),
                (
                    "question",
                    models.ForeignKey(
                        on_delete=django.db.models.deletion.PROTECT,
                        related_name="practice_answers",
                        to="theory.question",
                    ),
                ),
                (
                    "user",
                    models.ForeignKey(
                        on_delete=django.db.models.deletion.CASCADE,
                        related_name="theory_practice_answers",
                        to=settings.AUTH_USER_MODEL,
                    ),
                ),
            ],
            options={
                "ordering": ("-answered_at", "-id"),
                "indexes": [
                    models.Index(
                        fields=["user", "question", "-answered_at"],
                        name="theory_theo_user_id_e4f62f_idx",
                    ),
                    models.Index(
                        fields=["user", "is_correct"],
                        name="theory_theo_user_id_f7a7f6_idx",
                    ),
                ],
            },
        ),
    ]
