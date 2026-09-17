from django.db import migrations


class Migration(migrations.Migration):

    dependencies = [
        ("schools", "0125_branch_on_office_tasks_leads_and_service_orders"),
    ]

    operations = [
        migrations.DeleteModel(
            name="CourseDocumentAttachment",
        ),
    ]
