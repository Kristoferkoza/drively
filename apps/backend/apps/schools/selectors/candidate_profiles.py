from apps.common.db_scope import set_current_user

from ..models import CandidateProfile, CandidateProfileStatus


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


def get_live_candidate_profile(user, category: str):
    """The profile in play for this category, or None if there is none yet.

    Archived profiles are skipped rather than reused, because applying again is a new case and the closed record keeps its number.
    """
    return (
        get_user_candidate_profiles(user)
        .filter(category=category)
        .exclude(status=CandidateProfileStatus.ARCHIVED)
        .first()
    )
