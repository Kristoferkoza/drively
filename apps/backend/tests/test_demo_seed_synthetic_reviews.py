import pytest
from django.contrib.auth import get_user_model
from django.core.management import call_command
from rest_framework.test import APIClient

from apps.common.demo_seed.background.constants import BACKGROUND_STUDENT_EMAIL_PREFIX
from apps.common.demo_seed.constants import DEMO_EMAILS, PASSED_USER_EMAIL
from apps.common.demo_seed.registry import count_scenario, iter_scenario_objects
from apps.common.demo_seed.schools import DEMO_MANAGED_SCHOOL_SLUG
from apps.common.demo_seed.synthetic_reviews import SYNTHETIC_REVIEW_COUNT
from apps.schools.models import (
    CourseEnrollment,
    DrivingSchool,
    SchoolReview,
    SchoolReviewStatus,
)

pytestmark = pytest.mark.django_db

SCENARIO_KEY = f"demo:school:{DEMO_MANAGED_SCHOOL_SLUG}"


def _autowera():
    return DrivingSchool.objects.get(slug=DEMO_MANAGED_SCHOOL_SLUG)


# `seed_demo_data` runs `seed_school_course_offers --reset`, which deletes and
# recreates the demo school. Every row hanging off it - reviews included - is
# therefore recreated with a fresh primary key on each run, so idempotency has
# to be compared on stable business signatures, never on database ids.
def _review_signatures(school):
    return {
        (review.author_name, review.category.code, review.date, review.rating, review.status)
        for review in SchoolReview.objects.filter(school=school).select_related("category")
    }


def _review_enrollment_pairing(school):
    return {
        (review.author_name, review.category.code, review.date): (
            review.enrollment.user.email if review.enrollment_id else None
        )
        for review in SchoolReview.objects.filter(school=school).select_related(
            "category", "enrollment__user"
        )
    }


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

    # SEED-006 requires all three statuses so the panel's status filter and the
    # summary's public/pending/hidden counts each have data.
    assert reviews.filter(status=SchoolReviewStatus.PUBLIC).exists()
    assert reviews.filter(status=SchoolReviewStatus.PENDING).exists()
    assert reviews.filter(status=SchoolReviewStatus.HIDDEN).exists()

    assert count_scenario(SCENARIO_KEY) >= SYNTHETIC_REVIEW_COUNT
    registered_review_ids = {
        obj.pk for obj in iter_scenario_objects(SCENARIO_KEY) if isinstance(obj, SchoolReview)
    }
    assert registered_review_ids == set(reviews.values_list("id", flat=True))


def test_seed_demo_data_with_flag_twice_is_idempotent(seeded_questions):
    call_command("seed_demo_data", "--with-synthetic-reviews")
    first_signatures = _review_signatures(_autowera())
    assert len(first_signatures) == SYNTHETIC_REVIEW_COUNT

    call_command("seed_demo_data", "--with-synthetic-reviews")
    school = _autowera()
    second_signatures = _review_signatures(school)

    assert second_signatures == first_signatures
    # No logically equivalent duplicates piled up: the school still holds
    # exactly one review batch, and the rows dropped with the previous school
    # left no orphans behind under the demo slug.
    assert SchoolReview.objects.filter(school=school).count() == SYNTHETIC_REVIEW_COUNT
    assert (
        SchoolReview.objects.filter(school__slug=DEMO_MANAGED_SCHOOL_SLUG).count()
        == SYNTHETIC_REVIEW_COUNT
    )
    assert count_scenario(SCENARIO_KEY) >= SYNTHETIC_REVIEW_COUNT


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
        assert (
            has_completed_lesson or enrollment.practice_done > 0 or enrollment.status == "INACTIVE"
        )


def test_with_both_flags_link_only_background_students_never_curated_personas(seeded_questions):
    call_command("seed_demo_data", "--with-synthetic-school-data", "--with-synthetic-reviews")

    school = _autowera()
    linked = list(
        SchoolReview.objects.filter(school=school, enrollment__isnull=False).select_related(
            "enrollment__user"
        )
    )
    assert linked, "expected at least one review linked to a qualifying enrollment"
    for review in linked:
        email = review.enrollment.user.email
        # Curated, loginable personas keep their one review slot free so they can
        # still leave their own review; only volume `bg-student-*` enrollments
        # are occupied.
        assert email.startswith(BACKGROUND_STUDENT_EMAIL_PREFIX)
        assert email not in DEMO_EMAILS


def test_curated_persona_can_still_leave_own_review_after_synthetic_reviews(seeded_questions):
    """Regression: linking synthetic reviews to enrollments must not steal a
    curated persona's one-and-only review slot and trigger the serializer's
    `duplicate` error when they leave their own review."""
    call_command("seed_demo_data", "--with-synthetic-school-data", "--with-synthetic-reviews")

    school = _autowera()
    user = get_user_model().objects.get(email=PASSED_USER_EMAIL)
    enrollment = CourseEnrollment.objects.get(school=school, user=user)
    # The persona's review slot is free (no synthetic review occupies it).
    assert not SchoolReview.objects.filter(enrollment=enrollment).exists()

    client = APIClient()
    client.force_authenticate(user=user)
    response = client.post(
        f"/api/v1/schools/my-courses/{enrollment.uuid}/review/",
        {"rating": 5, "comment": "Świetny kurs, zdałem za pierwszym razem."},
        format="json",
    )

    assert response.status_code == 201, getattr(response, "data", response.content)
    review = SchoolReview.objects.get(enrollment=enrollment)
    assert review.author == user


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
    first_pairing = _review_enrollment_pairing(_autowera())

    call_command("seed_demo_data", "--with-synthetic-school-data", "--with-synthetic-reviews")
    school = _autowera()
    second_pairing = _review_enrollment_pairing(school)

    # Each review keeps its link to the same student's enrollment, identified by
    # the enrolled user's e-mail rather than by the recreated enrollment id.
    assert second_pairing == first_pairing
    assert any(email is not None for email in first_pairing.values())
    assert SchoolReview.objects.filter(school=school).count() == SYNTHETIC_REVIEW_COUNT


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


def test_reset_demo_school_data_keeps_a_real_review_by_nulling_its_enrollment(seeded_questions):
    """A real user review must survive `--reset-demo-school-data` even when it
    hangs off a demo enrollment. `SchoolReview.enrollment` is SET_NULL, not
    CASCADE (SEED-006, L26-DATA-02), so demo cleanup deletes the enrollment but
    only nulls the review's course link instead of deleting the review."""
    call_command("seed_demo_data", "--with-synthetic-school-data", "--with-synthetic-reviews")

    school = _autowera()
    user = get_user_model().objects.get(email=PASSED_USER_EMAIL)
    enrollment = CourseEnrollment.objects.get(school=school, user=user)

    client = APIClient()
    client.force_authenticate(user=user)
    response = client.post(
        f"/api/v1/schools/my-courses/{enrollment.uuid}/review/",
        {"rating": 5, "comment": "Prawdziwa opinia dodana recznie."},
        format="json",
    )
    assert response.status_code == 201, getattr(response, "data", response.content)
    real_review = SchoolReview.objects.get(author=user)
    assert real_review.enrollment_id == enrollment.id

    call_command("seed_demo_data", "--reset-demo-school-data")

    # The demo enrollment is gone, but the real review survives with its link
    # cleared; author, rating and comment are untouched.
    assert not CourseEnrollment.objects.filter(id=enrollment.id).exists()
    real_review.refresh_from_db()
    assert real_review.author == user
    assert real_review.enrollment_id is None
    assert real_review.rating == 5
    assert real_review.comment == "Prawdziwa opinia dodana recznie."
    # Every synthetic (author-less) review was still removed.
    assert not SchoolReview.objects.filter(school=school, author__isnull=True).exists()
    assert count_scenario(SCENARIO_KEY) == 0
