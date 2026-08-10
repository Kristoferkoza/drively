"""Drops the CTA click counter and the index built on it.

The counter existed for one endpoint, `posts/{uuid}/cta-redirect/`, which
counted a click and then redirected. Every link to it answered 404, because
`apps/web` neither serves nor proxies `/api/v1/*`: the browser asked the Next
server for a Django path. Both primary buttons on every Driver Zone detail page
went through it, which made it a launch blocker.

The endpoint served five targets. Four of them (an external material, a purchase
page, an external author profile, an employer site) leave with the decision that
a learning material is Drively text read in place and that the job board goes.
The fifth, the source of a legal update, survives as a plain external link: one
target does not need a counting redirect, and nobody asked how many people click
through to the official journal.

The popularity sort is unaffected. `view_count` was already its primary key and
this counter only broke ties.

See docs/superpowers/specs/2026-08-10-strefa-kierowcy-design.md.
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
