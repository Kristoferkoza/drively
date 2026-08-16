from apps.common.db_scope import set_current_user

from ..models import CandidateProfile, CandidateProfileStatus


def get_user_candidate_profiles(user):
    """The caller's own profiles, with the scope that lets the database agree.

    The student-side counterpart of resolve_active_membership, same as
    get_user_course_enrollments: this is where a request establishes that the
    profiles it is about belong to the caller, so it is where row level security
    learns whose paperwork may be read (L26-SEC-07). Without the declaration the
    policy sees no owner and the reader gets an empty list, or a refused insert.
    """
    set_current_user(user.pk)

    return (
        CandidateProfile.objects.filter(user=user)
        .select_related("blocked_by_school")
        .order_by("category")
    )


def get_live_candidate_profile(user, category: str):
    """The profile in play for this category, or None if there is none yet.

    Archived profiles are skipped rather than reused: applying again for a
    category already passed is a new case at the office, and the closed record
    keeps the number it ended with.
    """
    return (
        get_user_candidate_profiles(user)
        .filter(category=category)
        .exclude(status=CandidateProfileStatus.ARCHIVED)
        .first()
    )
