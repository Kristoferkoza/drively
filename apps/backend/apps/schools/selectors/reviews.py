from ..models import CourseEnrollment, SchoolReview
from ..models.choices import SchoolReviewStatus


def get_school_reviews(school):
    """Every review of one school, with what the list renders beside each."""

    return SchoolReview.objects.filter(school=school).select_related(
        "category", "author", "enrollment"
    )


def get_public_review(review_uuid):
    """The review a reader may report: only a published one is reportable."""

    return SchoolReview.objects.filter(status=SchoolReviewStatus.PUBLIC, uuid=review_uuid)


def lock_own_enrollment_for_review():
    """The course a review is written against, locked for the write.

    Any status, not only an active one: a finished course is the normal thing to review. Locked, because the one-to-one with the review is what keeps a second submit from becoming a second review.
    """

    return CourseEnrollment.objects.select_for_update(of=("self",)).select_related(
        "school",
        "course_offer",
        "course_offer__category",
    )
