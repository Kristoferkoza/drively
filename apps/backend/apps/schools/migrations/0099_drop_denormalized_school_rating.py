"""Drops `DrivingSchool.rating` and `DrivingSchool.review_count`.

Both were denormalized counters nothing recomputed after the seed wrote them, so
a school with forty reviews answered "rating": 0 beside five review objects.
`selectors/review_stats.py` annotates both numbers now, so the API shape is
unchanged.

Dropping a column is irreversible in the data it holds, and safe here because
every row held the value the seed wrote and no row was ever updated.
"""

from django.db import migrations


class Migration(migrations.Migration):

    dependencies = [
        ("schools", "0098_private_document_attachment_storage"),
    ]

    operations = [
        migrations.RemoveField(
            model_name="drivingschool",
            name="rating",
        ),
        migrations.RemoveField(
            model_name="drivingschool",
            name="review_count",
        ),
    ]
