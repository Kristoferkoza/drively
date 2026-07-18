from django.db import migrations, models


class Migration(migrations.Migration):
    dependencies = [
        ("schools", "0056_school_staff_membership_audit"),
    ]

    operations = [
        migrations.AddField(
            model_name="schoolstaffmembershipaudit",
            name="from_permissions",
            field=models.JSONField(blank=True, null=True),
        ),
        migrations.AddField(
            model_name="schoolstaffmembershipaudit",
            name="to_permissions",
            field=models.JSONField(blank=True, null=True),
        ),
        migrations.AlterField(
            model_name="schoolstaffmembershipaudit",
            name="action",
            field=models.CharField(
                choices=[
                    ("STATE_CHANGED", "Zmiana stanu członkostwa"),
                    ("PERMISSIONS_CHANGED", "Zmiana uprawnień członkostwa"),
                ],
                default="STATE_CHANGED",
                max_length=20,
            ),
        ),
        migrations.AlterField(
            model_name="schoolstaffmembershipaudit",
            name="from_status",
            field=models.CharField(
                blank=True,
                choices=[
                    ("invited", "Zaproszony"),
                    ("pending", "Oczekujący"),
                    ("active", "Aktywny"),
                    ("suspended", "Zawieszony"),
                    ("revoked", "Odwołany"),
                ],
                max_length=20,
            ),
        ),
        migrations.AlterField(
            model_name="schoolstaffmembershipaudit",
            name="to_status",
            field=models.CharField(
                blank=True,
                choices=[
                    ("invited", "Zaproszony"),
                    ("pending", "Oczekujący"),
                    ("active", "Aktywny"),
                    ("suspended", "Zawieszony"),
                    ("revoked", "Odwołany"),
                ],
                max_length=20,
            ),
        ),
    ]
