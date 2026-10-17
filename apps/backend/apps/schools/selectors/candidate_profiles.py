from django.db.models import F

from apps.common.db_scope import set_current_user

from ..models import CandidateProfile
from .course_offers import OCCUPIED_ENROLLMENT_STATUSES


def get_user_candidate_profiles(user):
    """The caller's own profiles, with the scope that lets the database agree.

    Where the request tells row level security whose paperwork this is, without which the policy sees no owner and answers with an empty list or a refused insert.
    """
    set_current_user(user.pk)

    return (
        CandidateProfile.objects.filter(user=user)
        .select_related("blocked_by_school")
        .order_by("category")
    )


def get_school_candidate_profile(school):
    """A profile the school may act on, reached through the course it teaches.

    The category has to match the course as well, because a school teaching B has no business learning that a C profile exists.
    """

    # Distinct, because a learner can run two courses of one category here,
    # suspended on one and active on the other.
    return CandidateProfile.objects.filter(
        user__course_enrollments__school=school,
        user__course_enrollments__status__in=OCCUPIED_ENROLLMENT_STATUSES,
        category=F("user__course_enrollments__category"),
    ).distinct()
