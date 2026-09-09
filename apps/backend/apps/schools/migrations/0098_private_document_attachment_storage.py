#
# Student document scans move out of MEDIA_ROOT into PRIVATE_MEDIA_ROOT, so no
# static handler can serve them by path. Metadata only: the column stays the same
# varchar and no stored value changes, because upload_to is untouched. Files
# written before this migration stay under the old root and become unreachable -
# acceptable here because the product has no real users yet and the demo seed
# creates no attachments, but a deployment with real uploads would need them
# copied across first.

from django.db import migrations, models

import apps.schools.models


class Migration(migrations.Migration):

    dependencies = [
        ("schools", "0097_funnel_school_listed"),
    ]

    operations = [
        migrations.AlterField(
            model_name="coursedocumentattachment",
            name="file",
            field=models.FileField(
                storage=apps.schools.models.private_document_storage,
                upload_to=apps.schools.models.course_document_attachment_upload_path,
            ),
        ),
    ]
