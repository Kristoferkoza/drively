"""Branch services: the only place outside the introducing migration that
creates a school's default branch, so the backfill and every school-creation
path copy the address the same way."""

from rest_framework.exceptions import ValidationError as DRFValidationError

from ..models import Branch
from ..models.choices import SchoolStaffDataScope

DEFAULT_BRANCH_NAME = "Oddział główny"


def ensure_default_branch(school) -> Branch:
    """The school's default branch, created from its address if missing.

    Race-safe: the key is the one ``unique_default_branch_per_school`` covers."""
    branch, _ = Branch.objects.get_or_create(
        school=school,
        is_default=True,
        defaults={
            "name": DEFAULT_BRANCH_NAME,
            "street": school.street,
            "postal_code": school.postal_code,
            "city": school.city,
            "latitude": school.latitude,
            "longitude": school.longitude,
        },
    )
    return branch


def resolve_membership_home_branch(membership) -> Branch:
    """The branch a resource created by ``membership`` belongs to.

    One assignment files there, none or several in the default; a lesson takes its instructor's branch, because on that path nobody can be asked.
    """
    assigned = list(membership.branches.all())
    if len(assigned) == 1:
        return assigned[0]
    return ensure_default_branch(membership.school)


def _active_assigned_branches(membership) -> list[Branch]:
    """The branches ``membership`` is assigned to and can still work in.

    Deactivating one leaves the assignment, so the raw list overstates the choice."""
    return list(membership.branches.filter(is_active=True).order_by("-is_default", "name"))


def get_creation_branch_choices(membership) -> list[Branch]:
    """The branches ``membership`` has to choose between when it creates.

    Empty below two active assignments: the old fallback filed into a branch the office could not see, so its own record vanished on save.
    """
    assigned = _active_assigned_branches(membership)
    return assigned if len(assigned) > 1 else []


def resolve_creation_branch(membership, branch_uuid=None) -> Branch:
    """The branch a record created by ``membership`` belongs to, chosen or implied.

    A named branch must be in the creator's reach, and no assignment means "none" rather than "all", so a branch-scoped member is refused.
    """
    assigned = _active_assigned_branches(membership)
    if branch_uuid is not None:
        if membership.data_scope == SchoolStaffDataScope.BRANCHES:
            branch = next((b for b in assigned if str(b.uuid) == str(branch_uuid)), None)
        else:
            branch = Branch.objects.filter(
                school=membership.school, is_active=True, uuid=branch_uuid
            ).first()
        if branch is None:
            raise DRFValidationError(
                {"branchUuid": "Ten oddział jest poza Twoim zasięgiem."}, code="branch_out_of_reach"
            )
        return branch
    if len(assigned) > 1:
        raise DRFValidationError(
            {"branchUuid": "Wybierz oddział, do którego trafi ten wpis."}, code="branch_required"
        )
    if len(assigned) == 1:
        return assigned[0]
    if membership.data_scope == SchoolStaffDataScope.BRANCHES:
        raise DRFValidationError(
            {
                "branchUuid": (
                    "Nie masz przypisanego żadnego oddziału, więc nie ma gdzie "
                    "zapisać tego wpisu. Poproś szkołę o przypisanie oddziału."
                )
            },
            code="no_branch_assigned",
        )
    return ensure_default_branch(membership.school)


def create_school_branch(school, fields):
    """A branch the office adds, never the default one.

    The default is the school's own address and there can only be one, which the database constraint keeps true.
    """

    return Branch.objects.create(school=school, is_default=False, **fields)
