"""Drops `DrivingSchool.rating` and `DrivingSchool.review_count`.

Both were denormalized counters that nothing recomputed after the seed wrote
them. One public response carried `"rating": 0`, `"reviewCount": 0` and five
review objects at the same time, on a school with forty reviews, and a candidate
read "0,0 Brak opinii" there.

Owner's decision, 2026-08-09: count from the reviews instead of storing the
answer. `selectors/review_stats.py` annotates both numbers, so the API shape is
unchanged and no client moves.

Dropping a column is destructive and irreversible in the data it holds. It is
safe here because the data was wrong: every row held the value the seed wrote
and no row was ever updated, so nothing is lost that the reviews do not already
say. The product has no released users yet.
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
