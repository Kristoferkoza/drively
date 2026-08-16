"""The borrow-and-release cycle of a candidate profile.

§ 8 of the 2016 regulation lets one training centre block a profile, and lets
the candidate ask the office to release it. Every move lives here rather than
in the callers, so "blocked by two schools at once" is impossible by
construction instead of by discipline.
"""

from datetime import date

from django.db import transaction
from django.utils import timezone

from apps.schools.models import CandidateProfile, CandidateProfileStatus


class CandidateProfileTransitionError(Exception):
    """A move the profile's current state does not allow."""


def read_for(requirement_status) -> CandidateProfile | None:
    """The profile behind a course, or None when the reader may not see it.

    The profile is row-level secured: it is reachable through its owner, or
    through an active course of theirs in the current school. An office listing
    documents walks every enrollment it has, finished ones included, so for some
    of them the descriptor raises `DoesNotExist` instead of handing back a row
    the reader is not scoped for. One such course answered the whole document
    list with a 500. Not seeing the profile is an answer in itself: the number
    is simply not shown.
    """
    if getattr(requirement_status, "candidate_profile_id", None) is None:
        return None

    try:
        return requirement_status.candidate_profile
    except CandidateProfile.DoesNotExist:
        return None


def _refuse_if_archived(profile: CandidateProfile) -> None:
    if profile.status == CandidateProfileStatus.ARCHIVED:
        raise CandidateProfileTransitionError(
            "Profil jest zarchiwizowany i nie można go już zmieniać."
        )


@transaction.atomic
def assign_number(
    profile: CandidateProfile, *, number: str, issued_at: date | None
) -> CandidateProfile:
    """Record the number the office issued, which makes the profile usable."""
    _refuse_if_archived(profile)

    profile.pkk_number = number
    profile.issued_at = issued_at
    # A profile only leaves AWAITING here. A blocked profile keeps its state:
    # correcting a mistyped number must not quietly free it from the school
    # that is holding it.
    if profile.status == CandidateProfileStatus.AWAITING:
        profile.status = CandidateProfileStatus.AVAILABLE

    profile.save(update_fields=("pkk_number", "issued_at", "status", "updated_at"))
    return profile


@transaction.atomic
def block_for_school(profile: CandidateProfile, *, school) -> CandidateProfile:
    """One school takes the profile for the duration of the training."""
    _refuse_if_archived(profile)

    # Re-read under a row lock: two front desks clicking at the same moment is
    # exactly the case this state is meant to arbitrate. SQLite ignores the
    # lock, so the fast lane exercises the status check below instead.
    locked = CandidateProfile.objects.select_for_update().get(pk=profile.pk)

    if locked.status == CandidateProfileStatus.BLOCKED:
        raise CandidateProfileTransitionError("Profil jest już pobrany przez inną szkołę.")

    # A profile still waiting for its number can be collected: the paper
    # travels to the starostwo and back on its own schedule (L26-FRM-03), and
    # the office records that journey whether or not the number reached us
    # first. Only "already held" and "archived" are refusals.

    locked.status = CandidateProfileStatus.BLOCKED
    locked.blocked_by_school = school
    locked.blocked_at = timezone.now()
    locked.released_at = None
    locked.save(
        update_fields=(
            "status",
            "blocked_by_school",
            "blocked_at",
            "released_at",
            "updated_at",
        )
    )
    return locked


@transaction.atomic
def release(profile: CandidateProfile) -> CandidateProfile:
    """The school hands the profile back, so another one may take it."""
    _refuse_if_archived(profile)

    profile.status = CandidateProfileStatus.AVAILABLE
    profile.blocked_by_school = None
    profile.released_at = timezone.now()
    profile.save(update_fields=("status", "blocked_by_school", "released_at", "updated_at"))
    return profile


def get_or_create_for_enrollment(enrollment) -> CandidateProfile:
    """The live profile this course is about, created on first mention.

    Filtered rather than `get_or_create`: the unique constraint ignores
    archived rows, so a plain lookup by (user, category) could hand back a
    profile that was closed by a passed exam years ago.
    """
    profile = (
        CandidateProfile.objects.filter(user=enrollment.user, category=enrollment.category)
        .exclude(status=CandidateProfileStatus.ARCHIVED)
        .first()
    )
    if profile is not None:
        return profile

    return CandidateProfile.objects.create(user=enrollment.user, category=enrollment.category)


@transaction.atomic
def apply_borrow_flags(
    profile: CandidateProfile, *, school, downloaded: bool | None, returned: bool | None
) -> CandidateProfile:
    """Translate the office's two tick boxes into the profile's state.

    The panel asks "pobrany" and "zwrócony" separately, because that is how the
    front desk thinks about a piece of paper travelling to the starostwo and
    back. The profile has one state, so the boxes are folded into it here
    rather than in the view.
    """
    _refuse_if_archived(profile)

    if downloaded is True and profile.status != CandidateProfileStatus.BLOCKED:
        block_for_school(profile, school=school)
        profile.refresh_from_db()
    elif downloaded is False:
        # Un-ticking says the profile was never collected, so the borrow leaves
        # no trace: an untrue date is worse than an empty one.
        profile.status = CandidateProfileStatus.AVAILABLE
        profile.blocked_by_school = None
        profile.blocked_at = None
        profile.save(update_fields=("status", "blocked_by_school", "blocked_at", "updated_at"))

    if returned is True and profile.released_at is None:
        release(profile)
    elif returned is False and profile.released_at is not None:
        profile.released_at = None
        profile.save(update_fields=("released_at", "updated_at"))

    return profile


@transaction.atomic
def archive(profile: CandidateProfile) -> CandidateProfile:
    """The case is closed: the exam is passed and the document is issued."""
    profile.status = CandidateProfileStatus.ARCHIVED
    profile.blocked_by_school = None
    profile.archived_at = timezone.now()
    profile.save(update_fields=("status", "blocked_by_school", "archived_at", "updated_at"))
    return profile
