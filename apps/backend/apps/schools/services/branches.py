"""Branch (oddział) services.

The only place that creates a school's default branch outside the introducing
migration. Keeping the field-copy in one function means the migration backfill
and any future school-creation path (seed, onboarding) stay in sync.
"""

from rest_framework.exceptions import ValidationError as DRFValidationError

from ..models import Branch
from ..models.choices import SchoolStaffDataScope

DEFAULT_BRANCH_NAME = "Oddział główny"


def ensure_default_branch(school) -> Branch:
    """Return ``school``'s default branch, creating it from the school's
    address if it does not exist yet.

    Idempotent and race-safe: ``get_or_create`` on the same
    ``(school, is_default=True)`` key the ``unique_default_branch_per_school``
    constraint covers means a concurrent caller reuses the winner's branch
    instead of surfacing an ``IntegrityError``.
    """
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

    A membership assigned to exactly one branch creates in that branch (so the
    creator can see their own record); anyone with none or several creates in
    the school's default branch. For several that is a record outside the
    creator's own reach, which is why enrolling a learner and planning a class
    ask for the branch instead (``resolve_creation_branch``), and so do
    an office task and a vehicle. What still reads this is a
    different question: a lesson and a paid enrolment take the branch of the
    **instructor** who will run them, not of whoever typed them in, because
    that is where the work happens. There is nobody to ask on those paths.

    The assignment list is the whole question here, not the data scope: an
    instructor who only ever sees their own lessons still works out of one
    branch, and what they create belongs there.
    """
    assigned = list(membership.branches.all())
    if len(assigned) == 1:
        return assigned[0]
    return ensure_default_branch(membership.school)


def _active_assigned_branches(membership) -> list[Branch]:
    """The branches ``membership`` is assigned to and can still work in.

    Deactivating a branch (``api/branches.py``) leaves the assignment in
    place, so the raw assignment list overstates a member's choice: one
    active branch plus one deactivated is one branch, not two.
    """
    return list(membership.branches.filter(is_active=True).order_by("-is_default", "name"))


def get_creation_branch_choices(membership) -> list[Branch]:
    """The branches ``membership`` has to choose between when it creates.

    Empty unless the membership is assigned to more than one active branch:
    with none or with one the record files itself and the form has nothing
    to ask. With several, the owner's ruling of 2026-09-05 is that the form
    asks, because the default branch the old rule fell back to was often one
    the office could not even see, so its own new record vanished from its
    list the moment it was saved.
    """
    assigned = _active_assigned_branches(membership)
    return assigned if len(assigned) > 1 else []


def resolve_creation_branch(membership, branch_uuid=None) -> Branch:
    """The branch a record created by ``membership`` belongs to, chosen or implied.

    A named branch has to be within the creator's reach, so the field cannot
    become a way around the data scope: a member scoped to branches picks
    among their own active branches, a school-wide member among the school's.
    A missing branch is refused only when there is a choice to make (more
    than one active assigned branch); one active branch files there.

    With none, a school-wide member files in the school's default branch, and
    a member scoped to branches is refused: the empty set is "none", never
    "all" (``selectors/branch_scope.py``), so falling back would hand that
    member a branch their own scope excludes, and with it the roster of a
    branch they cannot otherwise read. The write path refuses the pair the
    same way it refuses the OWN scope beside a whole-school key, and
    ``find_scope_contradictions`` stays the half that names what was written
    before the rule.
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
            raise DRFValidationError({"branchUuid": "Ten oddział jest poza Twoim zasięgiem."})
        return branch
    if len(assigned) > 1:
        raise DRFValidationError({"branchUuid": "Wybierz oddział, do którego trafi ten wpis."})
    if len(assigned) == 1:
        return assigned[0]
    if membership.data_scope == SchoolStaffDataScope.BRANCHES:
        raise DRFValidationError(
            {
                "branchUuid": (
                    "Nie masz przypisanego żadnego oddziału, więc nie ma gdzie "
                    "zapisać tego wpisu. Poproś szkołę o przypisanie oddziału."
                )
            }
        )
    return ensure_default_branch(membership.school)
