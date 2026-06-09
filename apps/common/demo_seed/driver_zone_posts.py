from .driver_zone_post_data.educational_materials import (
    build_demo_educational_material_posts,
)
from .driver_zone_post_data.job_offers import build_demo_job_offer_posts
from .driver_zone_post_data.legal_updates import build_demo_legal_update_posts
from .driver_zone_post_data.moderation_examples import (
    build_demo_moderation_example_posts,
)


def build_demo_driver_zone_posts(
    *,
    editorial_author,
    material_author,
    job_author,
    now,
):
    return [
        *build_demo_legal_update_posts(editorial_author=editorial_author, now=now),
        *build_demo_educational_material_posts(material_author=material_author, now=now),
        *build_demo_job_offer_posts(job_author=job_author, now=now),
        *build_demo_moderation_example_posts(
            editorial_author=editorial_author,
            material_author=material_author,
            job_author=job_author,
            now=now,
        ),
    ]
