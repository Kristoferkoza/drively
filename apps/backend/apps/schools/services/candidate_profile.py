"""The borrow-and-release cycle of a candidate profile (§ 8 of the regulation).

Every move lives here, so "blocked by two schools at once" is impossible by construction rather than by discipline.
"""

from datetime import date, datetime
from typing import NamedTuple

from django.db import transaction
from django.utils import timezone
from rest_framework import status
from rest_framework.exceptions import APIException

from apps.schools.models import CandidateProfile, CandidateProfileStatus


class CandidateProfileTransitionError(APIException):
    """A move the profile's current state does not allow.

    A conflict rather than a bad request: the payload was fine, it is the profile that is already somewhere else.
    """

    status_code = status.HTTP_409_CONFLICT
    default_detail = (
        "Tej zmiany nie można wykonać przy obecnym statusie profilu. "
        "Odśwież stronę i sprawdź jego status."
    )
    default_code = "candidate_profile_transition"


def read_for(requirement_status) -> CandidateProfile | None:
    """The profile behind a course, or None when the reader may not see it.

    Row-level secured, so a finished course in a document listing raises instead of handing a row back, and one such course answered the whole list with a 500.
    """
    if getattr(requirement_status, "candidate_profile_id", None) is None:
        return None

    try:
        return requirement_status.candidate_profile
    except CandidateProfile.DoesNotExist:
        return None


class CoursePkk(NamedTuple):
    number: str
    downloaded_at: datetime | None
    returned_at: datetime | None


def course_pkk(enrollment) -> CoursePkk:
    """What a course states about its PKK profile: live while it runs, frozen at closing.

    Row level security hides the profile from a school once its course closes, so a closed course answers with its copy.
    """
    if enrollment.closed_at is not None:
        return CoursePkk(
            enrollment.closed_pkk_number,
            enrollment.closed_pkk_downloaded_at,
            enrollment.closed_pkk_returned_at,
        )

    profile = read_for(getattr(enrollment, "requirement_status", None))
    if profile is None:
        return CoursePkk("", None, None)
    # The dates of another school's borrow are its own, not this course's.
    if _held_by_another_school(profile, enrollment.school_id):
        return CoursePkk(profile.pkk_number, None, None)
    return CoursePkk(profile.pkk_number, profile.blocked_at, profile.released_at)


def _held_by_another_school(profile: CandidateProfile, school_id: int) -> bool:
    return profile.blocked_by_school_id not in (None, school_id)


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

    # A profile still waiting for its number can be collected: the paper travels
    # on its own schedule. Only "already held" and "archived" are refusals.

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
def release(profile: CandidateProfile, *, school) -> CandidateProfile:
    """The school hands the profile back, so another one may take it."""
    locked = CandidateProfile.objects.select_for_update().get(pk=profile.pk)
    _refuse_if_archived(locked)
    if _held_by_another_school(locked, school.id):
        raise CandidateProfileTransitionError(
            "Profil trzyma inna szkoła i tylko ona może go zwrócić."
        )

    locked.status = CandidateProfileStatus.AVAILABLE
    locked.blocked_by_school = None
    locked.released_at = timezone.now()
    locked.save(update_fields=("status", "blocked_by_school", "released_at", "updated_at"))
    return locked


def _live_profile(enrollment) -> CandidateProfile | None:
    # Filtered rather than `get`, because the constraint ignores archived rows
    # and a plain lookup could hand back one closed years ago.
    return (
        CandidateProfile.objects.filter(user_id=enrollment.user_id, category=enrollment.category)
        .exclude(status=CandidateProfileStatus.ARCHIVED)
        .first()
    )


def get_or_create_for_enrollment(enrollment) -> CandidateProfile:
    """The live profile this course is about, created on first mention."""
    profile = _live_profile(enrollment)
    if profile is not None:
        return profile

    return CandidateProfile.objects.create(user=enrollment.user, category=enrollment.category)


def is_held_by_another_school(enrollment) -> bool:
    """Whether another school holds the profile this course is about, linked to the course yet or not."""
    profile = _live_profile(enrollment)
    return profile is not None and _held_by_another_school(profile, enrollment.school_id)


@transaction.atomic
def apply_borrow_flags(
    profile: CandidateProfile, *, school, downloaded: bool | None, returned: bool | None
) -> CandidateProfile:
    """Translate the office's two tick boxes into the profile's state.

    The front desk thinks in two boxes and the profile has one state, so they are folded here rather than in the view.
    """
    # Locked, so a hold another school takes meanwhile is seen before a tick undoes it.
    profile = CandidateProfile.objects.select_for_update().get(pk=profile.pk)
    _refuse_if_archived(profile)
    # The boxes record this school's own borrow; another school's hold is not theirs to clear.
    if _held_by_another_school(profile, school.id):
        return profile

    if downloaded is True and profile.status != CandidateProfileStatus.BLOCKED:
        profile = block_for_school(profile, school=school)
    elif downloaded is False:
        # Un-ticking says the profile was never collected, so the borrow leaves
        # no trace: an untrue date is worse than an empty one.
        profile.status = CandidateProfileStatus.AVAILABLE
        profile.blocked_by_school = None
        profile.blocked_at = None
        profile.save(update_fields=("status", "blocked_by_school", "blocked_at", "updated_at"))

    if returned is True and profile.released_at is None:
        profile = release(profile, school=school)
    elif returned is False and profile.released_at is not None:
        profile.released_at = None
        profile.save(update_fields=("released_at", "updated_at"))

    return profile


@transaction.atomic
def archive(profile: CandidateProfile) -> CandidateProfile:
    """The case is closed: the exam is passed and the document is issued."""
    profile.status = CandidateProfileStatus.ARCHIVED
    profile.blocked_by_school = None
    profile.save(update_fields=("status", "blocked_by_school", "updated_at"))
    return profile
