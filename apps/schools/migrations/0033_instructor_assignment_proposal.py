import uuid

import django.db.models.deletion
from django.conf import settings
from django.db import migrations, models


class Migration(migrations.Migration):
    dependencies = [
        migrations.swappable_dependency(settings.AUTH_USER_MODEL),
        ("schools", "0032_course_instructor_assignment_history"),
    ]

    operations = [
        migrations.CreateModel(
            name="InstructorAssignmentProposal",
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
                    "uuid",
                    models.UUIDField(default=uuid.uuid4, editable=False, unique=True),
                ),
                (
                    "status",
                    models.CharField(
                        choices=[
                            ("PENDING", "Oczekuje na decyzję"),
                            ("ACCEPTED", "Zaakceptowana"),
                            ("DECLINED", "Odrzucona"),
                            ("EXPIRED", "Wygasła"),
                            ("CANCELLED", "Anulowana"),
                        ],
                        default="PENDING",
                        max_length=20,
                    ),
                ),
                (
                    "reason",
                    models.CharField(
                        choices=[
                            ("LONG_WAIT", "Krótszy czas oczekiwania"),
                            ("VACATION", "Urlop lub nieobecność instruktora"),
                            ("NO_AVAILABILITY", "Brak wolnych terminów"),
                            ("ORGANIZATION_CHANGE", "Zmiana organizacyjna"),
                            ("OTHER", "Inny powód"),
                        ],
                        default="LONG_WAIT",
                        max_length=32,
                    ),
                ),
                ("message", models.TextField(blank=True)),
                ("response_note", models.TextField(blank=True)),
                ("expires_at", models.DateTimeField()),
                ("responded_at", models.DateTimeField(blank=True, null=True)),
                ("created_at", models.DateTimeField(auto_now_add=True)),
                ("updated_at", models.DateTimeField(auto_now=True)),
                (
                    "created_by",
                    models.ForeignKey(
                        blank=True,
                        null=True,
                        on_delete=django.db.models.deletion.SET_NULL,
                        related_name="created_instructor_assignment_proposals",
                        to=settings.AUTH_USER_MODEL,
                    ),
                ),
                (
                    "enrollment",
                    models.ForeignKey(
                        on_delete=django.db.models.deletion.CASCADE,
                        related_name="instructor_assignment_proposals",
                        to="schools.courseenrollment",
                    ),
                ),
                (
                    "previous_assigned_instructor",
                    models.ForeignKey(
                        blank=True,
                        null=True,
                        on_delete=django.db.models.deletion.SET_NULL,
                        related_name="assignment_proposals_as_previous_assignment",
                        to="schools.schoolstaffmembership",
                    ),
                ),
                (
                    "previous_preferred_instructor",
                    models.ForeignKey(
                        blank=True,
                        null=True,
                        on_delete=django.db.models.deletion.SET_NULL,
                        related_name="assignment_proposals_as_previous_preference",
                        to="schools.schoolinstructor",
                    ),
                ),
                (
                    "proposed_instructor",
                    models.ForeignKey(
                        on_delete=django.db.models.deletion.CASCADE,
                        related_name="proposed_instructor_assignments",
                        to="schools.schoolstaffmembership",
                    ),
                ),
                (
                    "school",
                    models.ForeignKey(
                        on_delete=django.db.models.deletion.CASCADE,
                        related_name="instructor_assignment_proposals",
                        to="schools.drivingschool",
                    ),
                ),
            ],
            options={
                "ordering": ("-created_at", "-id"),
            },
        ),
        migrations.AlterField(
            model_name="courseinstructorassignmenthistory",
            name="action",
            field=models.CharField(
                choices=[
                    ("ASSIGNED", "Przypisano instruktora"),
                    ("CHANGED", "Zmieniono instruktora"),
                    ("UNASSIGNED", "Usunięto przypisanie instruktora"),
                    ("NOTE_UPDATED", "Zaktualizowano notatkę przypisania"),
                    ("PROPOSAL_SENT", "Wysłano propozycję instruktora"),
                    ("PROPOSAL_CANCELLED", "Anulowano propozycję instruktora"),
                    ("PROPOSAL_ACCEPTED", "Zaakceptowano propozycję instruktora"),
                    ("PROPOSAL_DECLINED", "Odrzucono propozycję instruktora"),
                ],
                max_length=20,
            ),
        ),
        migrations.AddIndex(
            model_name="instructorassignmentproposal",
            index=models.Index(
                fields=["enrollment", "status", "-created_at"],
                name="instr_prop_enroll_status_idx",
            ),
        ),
        migrations.AddIndex(
            model_name="instructorassignmentproposal",
            index=models.Index(
                fields=["school", "status", "expires_at"],
                name="instr_prop_school_status_idx",
            ),
        ),
        migrations.AddIndex(
            model_name="instructorassignmentproposal",
            index=models.Index(
                fields=["proposed_instructor", "status"],
                name="instr_prop_instructor_idx",
            ),
        ),
        migrations.AddConstraint(
            model_name="instructorassignmentproposal",
            constraint=models.UniqueConstraint(
                condition=models.Q(status="PENDING"),
                fields=("enrollment",),
                name="unique_pending_instr_proposal",
            ),
        ),
    ]
