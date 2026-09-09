from django.conf import settings
from django.db import migrations, models


class Migration(migrations.Migration):

    dependencies = [
        ("theory", "0016_question_mobile_media"),
        migrations.swappable_dependency(settings.AUTH_USER_MODEL),
    ]

    operations = [
        migrations.AddField(
            model_name="examsession",
            name="client_session_id",
            field=models.CharField(blank=True, default="", max_length=64),
        ),
        migrations.AddField(
            model_name="theorypracticeanswer",
            name="client_answer_id",
            field=models.CharField(blank=True, default="", max_length=64),
        ),
        migrations.AddConstraint(
            model_name="examsession",
            constraint=models.UniqueConstraint(
                condition=models.Q(("client_session_id", ""), _negated=True),
                fields=("user", "client_session_id"),
                name="unique_offline_theory_exam_per_user",
            ),
        ),
        migrations.AddConstraint(
            model_name="theorypracticeanswer",
            constraint=models.UniqueConstraint(
                condition=models.Q(("client_answer_id", ""), _negated=True),
                fields=("user", "client_answer_id"),
                name="unique_offline_practice_answer_per_user",
            ),
        ),
    ]
