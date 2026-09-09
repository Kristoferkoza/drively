"""Drops the CTA click counter and the index built on it.

It counted clicks through `posts/{uuid}/cta-redirect/`, an endpoint every link
answered 404 for, because `apps/web` neither serves nor proxies `/api/v1/*`.
Four of its five targets left with the scope decision, and the fifth is a plain
external link now. The popularity sort is unaffected: `view_count` was already
its primary key and this counter only broke ties.
"""

from django.db import migrations


class Migration(migrations.Migration):

    dependencies = [
        ("driver_zone", "0036_rebrand_driver_zone_choice_labels"),
    ]

    operations = [
        migrations.RemoveIndex(
            model_name="driverzonepost",
            name="dz_post_cta_click_idx",
        ),
        migrations.RemoveField(
            model_name="driverzonepost",
            name="cta_click_count",
        ),
    ]
