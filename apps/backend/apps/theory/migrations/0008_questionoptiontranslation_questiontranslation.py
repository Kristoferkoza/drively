import django.db.models.deletion
from django.db import migrations, models


class Migration(migrations.Migration):

    dependencies = [
        ("theory", "0007_stabilize_index_names"),
    ]

    operations = [
        migrations.CreateModel(
            name="QuestionOptionTranslation",
            fields=[
                (
                    "id",
                    models.BigAutoField(
                        auto_created=True, primary_key=True, serialize=False, verbose_name="ID"
                    ),
                ),
                (
                    "language",
                    models.CharField(
                        choices=[("uk", "Ukrainski"), ("de", "Niemiecki"), ("en", "Angielski")],
                        max_length=5,
                    ),
                ),
                ("label", models.CharField(max_length=500)),
                (
                    "option",
                    models.ForeignKey(
                        on_delete=django.db.models.deletion.CASCADE,
                        related_name="translations",
                        to="theory.questionoption",
                    ),
                ),
            ],
            options={
                "indexes": [
                    models.Index(
                        fields=["option", "language"], name="theory_ques_option__e872d2_idx"
                    )
                ],
                "constraints": [
                    models.UniqueConstraint(
                        fields=("option", "language"),
                        name="unique_question_option_translation_language",
                    )
                ],
            },
        ),
        migrations.CreateModel(
            name="QuestionTranslation",
            fields=[
                (
                    "id",
                    models.BigAutoField(
                        auto_created=True, primary_key=True, serialize=False, verbose_name="ID"
                    ),
                ),
                (
                    "language",
                    models.CharField(
                        choices=[("uk", "Ukrainski"), ("de", "Niemiecki"), ("en", "Angielski")],
                        max_length=5,
                    ),
                ),
                ("text", models.TextField()),
                (
                    "question",
                    models.ForeignKey(
                        on_delete=django.db.models.deletion.CASCADE,
                        related_name="translations",
                        to="theory.question",
                    ),
                ),
            ],
            options={
                "indexes": [
                    models.Index(
                        fields=["question", "language"], name="theory_ques_questio_32642f_idx"
                    )
                ],
                "constraints": [
                    models.UniqueConstraint(
                        fields=("question", "language"), name="unique_question_translation_language"
                    )
                ],
            },
        ),
    ]
