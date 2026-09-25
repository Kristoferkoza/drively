from django.http import Http404
from rest_framework.exceptions import APIException, ValidationError

from ..permissions import has_school_permission
from ..selectors.object_scope import instructor_within_branch_scope
from ..selectors.staff import get_active_school_memberships

TEACHING_PERMISSION = "canTeachLessons"


def resolve_teaching_instructor(
    membership,
    instructor_uuid=None,
    *,
    may_act_for_others: bool,
    out_of_reach: APIException,
    required_message: str,
    missing: APIException | None = None,
):
    """The instructor a request acts for: the one named, or else the caller who teaches.

    A colleague is reachable only when the caller may act for others and the colleague
    is within the caller's branches; each endpoint names its own refusal.
    """

    if instructor_uuid:
        instructor = (
            get_active_school_memberships(membership.school)
            .filter(user__uuid=instructor_uuid)
            .first()
        )
        if instructor is None:
            raise missing or Http404
        if not has_school_permission(instructor, TEACHING_PERMISSION):
            raise ValidationError(
                {"instructorUuid": "Wybrany pracownik nie prowadzi jazd w tej szkole."},
                code="not_an_instructor",
            )
        if instructor.id != membership.id and (
            not may_act_for_others or not instructor_within_branch_scope(membership, instructor)
        ):
            raise out_of_reach
        return instructor

    if has_school_permission(membership, TEACHING_PERMISSION):
        return membership

    raise ValidationError({"instructorUuid": required_message}, code="instructor_required")
