from django.db import migrations, models


def migrate_mock_provider_to_demo(apps, schema_editor):
    CoursePayment = apps.get_model("schools", "CoursePayment")
    CoursePayment.objects.filter(provider="MOCK").update(provider="DEMO")


class Migration(migrations.Migration):

    dependencies = [
        ("schools", "0013_course_exam"),
    ]

    operations = [
        migrations.RunPython(migrate_mock_provider_to_demo, migrations.RunPython.noop),
        migrations.AlterField(
            model_name="coursepayment",
            name="provider",
            field=models.CharField(
                choices=[
                    ("DEMO", "Demo"),
                    ("MANUAL", "Ręczna"),
                    ("EXTERNAL", "Zewnętrzna"),
                ],
                default="DEMO",
                max_length=32,
            ),
        ),
    ]
