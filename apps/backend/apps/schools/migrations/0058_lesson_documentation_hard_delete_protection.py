import django.db.models.deletion
from django.conf import settings
from django.db import migrations, models


class Migration(migrations.Migration):

    dependencies = [
        ("schools", "0057_membership_audit_permissions"),
        migrations.swappable_dependency(settings.AUTH_USER_MODEL),
    ]

    operations = [
        migrations.AlterField(
            model_name="lessondocumentationauditlog",
            name="lesson",
            field=models.ForeignKey(
                on_delete=django.db.models.deletion.PROTECT,
                related_name="documentation_audit_logs",
                to="schools.drivinglesson",
            ),
        ),
        migrations.AlterField(
            model_name="lessondocumentationauditlog",
            name="school",
            field=models.ForeignKey(
                on_delete=django.db.models.deletion.PROTECT,
                related_name="lesson_documentation_audit_logs",
                to="schools.drivingschool",
            ),
        ),
        migrations.AlterField(
            model_name="lessonofficialentry",
            name="lesson",
            field=models.OneToOneField(
                on_delete=django.db.models.deletion.PROTECT,
                related_name="official_entry",
                to="schools.drivinglesson",
            ),
        ),
        migrations.AlterField(
            model_name="lessonofficialentry",
            name="school",
            field=models.ForeignKey(
                on_delete=django.db.models.deletion.PROTECT,
                related_name="lesson_official_entries",
                to="schools.drivingschool",
            ),
        ),
        migrations.AlterField(
            model_name="schoolstaffmembership",
            name="school",
            field=models.ForeignKey(
                on_delete=django.db.models.deletion.PROTECT,
                related_name="staff_memberships",
                to="schools.drivingschool",
            ),
        ),
        migrations.AlterField(
            model_name="schoolstaffmembership",
            name="user",
            field=models.ForeignKey(
                on_delete=django.db.models.deletion.PROTECT,
                related_name="school_staff_memberships",
                to=settings.AUTH_USER_MODEL,
            ),
        ),
    ]
