import django.core.serializers.json
from django.db import migrations, models


def _display_name(user):
    # The panel's naming from presenters.users, copied because a migration imports no app code.
    if user is None:
        return ""
    return f"{user.first_name} {user.last_name}".strip() or user.email


def freeze_issued_details(apps, schema_editor):
    """Freezes what each issued certificate printed until now, and a deleted account's real identity."""
    Certificate = apps.get_model("schools", "TrainingCompletionCertificate")
    certificates = Certificate.objects.using(schema_editor.connection.alias).select_related(
        "enrollment__user", "enrollment__school", "issued_by"
    )
    for certificate in certificates:
        enrollment = certificate.enrollment
        student = enrollment.user
        school = enrollment.school
        anonymized = bool(student.anonymized_at)
        certificate.issued_details = {
            "issuedByName": _display_name(certificate.issued_by),
            "school": {
                "name": school.name,
                "city": school.city,
                "street": school.street,
                "registryNumber": school.registry_number,
            },
            "student": {
                "fullName": enrollment.student_name if anonymized else _display_name(student),
                "birthDate": enrollment.student_birth_date if anonymized else student.birth_date,
            },
            "training": {
                "category": enrollment.category,
                "courseLabel": enrollment.course_label,
                "startedAt": enrollment.started_at,
                "closedAt": enrollment.closed_at,
            },
        }
        certificate.save(update_fields=["issued_details"])


class Migration(migrations.Migration):

    dependencies = [
        ("schools", "0136_courseenrollment_uniq_register_ordinal"),
        ("users", "0025_account_anonymisation"),
    ]

    operations = [
        migrations.AddField(
            model_name="trainingcompletioncertificate",
            name="issued_details",
            field=models.JSONField(
                blank=True, default=dict, encoder=django.core.serializers.json.DjangoJSONEncoder
            ),
        ),
        # Reversing drops the column, so there is nothing to undo first.
        migrations.RunPython(freeze_issued_details, migrations.RunPython.noop),
    ]
