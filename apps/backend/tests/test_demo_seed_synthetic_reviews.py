import pytest
from django.core.management import call_command

from apps.common.demo_seed.registry import count_scenario, iter_scenario_objects
from apps.common.demo_seed.schools import DEMO_MANAGED_SCHOOL_SLUG
from apps.common.demo_seed.synthetic_reviews import SYNTHETIC_REVIEW_COUNT
from apps.schools.models import DrivingSchool, SchoolReview, SchoolReviewStatus

pytestmark = pytest.mark.django_db

SCENARIO_KEY = f"demo:school:{DEMO_MANAGED_SCHOOL_SLUG}"


def _autowera():
    return DrivingSchool.objects.get(slug=DEMO_MANAGED_SCHOOL_SLUG)


def test_seed_demo_data_without_flag_creates_no_synthetic_reviews(seeded_questions):
    call_command("seed_demo_data")

    school = _autowera()
    assert SchoolReview.objects.filter(school=school).count() == 0


def test_seed_demo_data_with_flag_creates_reviews_spanning_multiple_months(seeded_questions):
    call_command("seed_demo_data", "--with-synthetic-reviews")

    school = _autowera()
    reviews = SchoolReview.objects.filter(school=school)

    assert 30 <= reviews.count() <= 50
    assert reviews.count() == SYNTHETIC_REVIEW_COUNT

    distinct_months = {(review.date.year, review.date.month) for review in reviews}
    assert len(distinct_months) > 1

    assert reviews.filter(status=SchoolReviewStatus.PUBLIC).exists()
    assert reviews.filter(status=SchoolReviewStatus.PENDING).exists()

    assert count_scenario(SCENARIO_KEY) >= SYNTHETIC_REVIEW_COUNT
    registered_review_ids = {
        obj.pk for obj in iter_scenario_objects(SCENARIO_KEY) if isinstance(obj, SchoolReview)
    }
    assert registered_review_ids == set(reviews.values_list("id", flat=True))


def test_seed_demo_data_with_flag_twice_is_idempotent(seeded_questions):
    call_command("seed_demo_data", "--with-synthetic-reviews")
    school = _autowera()
    first_ids = set(SchoolReview.objects.filter(school=school).values_list("id", flat=True))

    call_command("seed_demo_data", "--with-synthetic-reviews")
    second_ids = set(SchoolReview.objects.filter(school=school).values_list("id", flat=True))

    assert SchoolReview.objects.filter(school=school).count() == SYNTHETIC_REVIEW_COUNT
    assert first_ids == second_ids


def test_with_synthetic_reviews_is_independent_of_synthetic_school_data(seeded_questions):
    call_command("seed_demo_data", "--with-synthetic-reviews")

    school = _autowera()
    reviews = SchoolReview.objects.filter(school=school)
    assert reviews.count() == SYNTHETIC_REVIEW_COUNT
    # The workflow opt-in was never passed, so no synthetic enrollments exist,
    # confirming the two flags are independently gated.
    assert school.reviews.count() == SYNTHETIC_REVIEW_COUNT
    assert not reviews.filter(enrollment__isnull=False).exists()


def test_with_both_flags_links_reviews_to_qualifying_enrollments_with_matching_category(
    seeded_questions,
):
    call_command("seed_demo_data", "--with-synthetic-school-data", "--with-synthetic-reviews")

    school = _autowera()
    reviews = SchoolReview.objects.filter(school=school)
    assert reviews.count() == SYNTHETIC_REVIEW_COUNT

    linked = list(reviews.filter(enrollment__isnull=False).select_related("enrollment"))
    assert linked, "expected at least one review linked to a qualifying enrollment"

    for review in linked:
        enrollment = review.enrollment
        assert enrollment.school_id == school.id
        assert enrollment.category == review.category.code
        has_completed_lesson = enrollment.driving_lessons.filter(status="COMPLETED").exists()
        assert has_completed_lesson or enrollment.practice_done > 0 or enrollment.status == "INACTIVE"


def test_with_both_flags_never_links_the_same_enrollment_to_two_reviews(seeded_questions):
    call_command("seed_demo_data", "--with-synthetic-school-data", "--with-synthetic-reviews")

    school = _autowera()
    enrollment_ids = list(
        SchoolReview.objects.filter(school=school, enrollment__isnull=False).values_list(
            "enrollment_id", flat=True
        )
    )
    assert len(enrollment_ids) == len(set(enrollment_ids))


def test_with_both_flags_twice_keeps_the_same_enrollment_review_pairing(seeded_questions):
    call_command("seed_demo_data", "--with-synthetic-school-data", "--with-synthetic-reviews")
    school = _autowera()
    first_pairs = dict(
        SchoolReview.objects.filter(school=school).values_list("id", "enrollment_id")
    )

    call_command("seed_demo_data", "--with-synthetic-school-data", "--with-synthetic-reviews")
    second_pairs = dict(
        SchoolReview.objects.filter(school=school).values_list("id", "enrollment_id")
    )

    assert first_pairs == second_pairs
    assert any(enrollment_id is not None for enrollment_id in first_pairs.values())


def test_reset_demo_school_data_removes_synthetic_reviews_and_keeps_real_reviews_empty(
    seeded_questions,
):
    call_command("seed_demo_data", "--with-synthetic-reviews")
    school = _autowera()
    assert SchoolReview.objects.filter(school=school).count() == SYNTHETIC_REVIEW_COUNT

    call_command("seed_demo_data", "--reset-demo-school-data")

    assert SchoolReview.objects.filter(school=school).count() == 0
    assert count_scenario(SCENARIO_KEY) == 0
    # AUTOWERA's profile has seed_reviews=False, so real-only seeding never
    # created reviews for it either, before or after the synthetic batch.
    call_command("seed_school_course_offers", reset=True)
    assert SchoolReview.objects.filter(school=school).count() == 0
