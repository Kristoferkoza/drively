import uuid

import django.db.models.deletion
from django.conf import settings
from django.db import migrations, models


class Migration(migrations.Migration):

    dependencies = [
        ("driver_zone", "0039_drop_personalization_and_ratings"),
        migrations.swappable_dependency(settings.AUTH_USER_MODEL),
    ]

    operations = [
        migrations.CreateModel(
            name="LearnerDeclaration",
            fields=[
                (
                    "id",
                    models.BigAutoField(
                        auto_created=True, primary_key=True, serialize=False, verbose_name="ID"
                    ),
                ),
                ("uuid", models.UUIDField(default=uuid.uuid4, editable=False, unique=True)),
                (
                    "kind",
                    models.CharField(
                        choices=[
                            ("MEDICAL_BOOKED", "Badanie lekarskie umówione"),
                            ("PKK_APPLIED", "Wniosek o PKK złożony"),
                            ("WORD_BOOKED", "Termin w WORD zapisany"),
                            ("DOCUMENT_COLLECTED", "Dokument odebrany w urzędzie"),
                        ],
                        max_length=32,
                    ),
                ),
                ("happened_on", models.DateField()),
                ("note", models.TextField(blank=True)),
                ("created_at", models.DateTimeField(auto_now_add=True)),
                ("updated_at", models.DateTimeField(auto_now=True)),
                (
                    "user",
                    models.ForeignKey(
                        on_delete=django.db.models.deletion.CASCADE,
                        related_name="driver_zone_declarations",
                        to=settings.AUTH_USER_MODEL,
                    ),
                ),
            ],
            options={
                "ordering": ("-happened_on", "-id"),
                "indexes": [
                    models.Index(fields=["user", "kind"], name="dz_declaration_user_kind_idx")
                ],
                "constraints": [
                    models.UniqueConstraint(
                        fields=("user", "kind"), name="uniq_learner_declaration_kind"
                    )
                ],
            },
        ),
    ]
