import django.db.models.deletion
from django.conf import settings
from django.db import migrations, models


class Migration(migrations.Migration):

    dependencies = [
        ("schools", "0081_schoolstaffmembership_instructor_licence_valid_until_and_more"),
        migrations.swappable_dependency(settings.AUTH_USER_MODEL),
    ]

    operations = [
        migrations.AddField(
            model_name="courseexam",
            name="course_scope",
            field=models.TextField(blank=True),
        ),
        migrations.AddField(
            model_name="courseexam",
            name="examiner",
            field=models.ForeignKey(
                blank=True,
                null=True,
                on_delete=django.db.models.deletion.SET_NULL,
                related_name="examined_course_exams",
                to="schools.schoolstaffmembership",
            ),
        ),
        migrations.AddField(
            model_name="courseexam",
            name="examiner_signed_at",
            field=models.DateTimeField(blank=True, null=True),
        ),
        migrations.AddField(
            model_name="courseexam",
            name="examiner_signed_by",
            field=models.ForeignKey(
                blank=True,
                null=True,
                on_delete=django.db.models.deletion.SET_NULL,
                related_name="signed_exam_sheets_as_examiner",
                to=settings.AUTH_USER_MODEL,
            ),
        ),
        migrations.AddField(
            model_name="courseexam",
            name="remarks",
            field=models.TextField(blank=True),
        ),
        migrations.AddField(
            model_name="courseexam",
            name="student_signed_at",
            field=models.DateTimeField(blank=True, null=True),
        ),
    ]
