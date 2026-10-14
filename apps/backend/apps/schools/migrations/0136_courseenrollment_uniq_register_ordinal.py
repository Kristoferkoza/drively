import django.db.models.functions.datetime
from django.conf import settings
from django.db import migrations, models


class Migration(migrations.Migration):

    dependencies = [
        ("schools", "0135_staff_membership_audit_teaching"),
        migrations.swappable_dependency(settings.AUTH_USER_MODEL),
    ]

    operations = [
        migrations.AddConstraint(
            model_name="courseenrollment",
            constraint=models.UniqueConstraint(
                models.F("school"),
                django.db.models.functions.datetime.ExtractYear("started_at"),
                models.F("closed_ordinal"),
                name="uniq_register_ordinal",
            ),
        ),
    ]
