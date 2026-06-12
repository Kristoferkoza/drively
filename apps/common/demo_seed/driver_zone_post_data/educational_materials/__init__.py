from .after_exam import build_after_exam_material_posts
from .course_start import build_course_start_material_posts
from .exam_preparation import build_exam_preparation_material_posts


def build_demo_educational_material_posts(
    *,
    material_author,
    now,
):
    course_start_posts = build_course_start_material_posts(
        material_author=material_author,
        now=now,
    )
    exam_preparation_posts = build_exam_preparation_material_posts(
        material_author=material_author,
        now=now,
    )
    after_exam_posts = build_after_exam_material_posts(
        material_author=material_author,
        now=now,
    )

    return [
        *course_start_posts[:2],
        *exam_preparation_posts[:7],
        *after_exam_posts[:3],
        course_start_posts[2],
        *after_exam_posts[3:],
        course_start_posts[3],
        *exam_preparation_posts[7:],
        course_start_posts[4],
    ]
