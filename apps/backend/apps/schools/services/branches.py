"""Branch (oddział) services.

The only place that creates a school's default branch outside the introducing
migration. Keeping the field-copy in one function means the migration backfill
and any future school-creation path (seed, onboarding) stay in sync.
"""

from ..models import Branch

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

    A membership scoped to exactly one branch creates in that branch (so the
    creator can see their own record); anyone school-wide or scoped to several
    branches creates in the school's default branch. Explicit per-resource
    branch selection at creation time is a UST-02 concern.

    The assignment list is the whole question here, not the data scope: an
    instructor who only ever sees their own lessons still works out of one
    branch, and what they create belongs there.
    """
    assigned = list(membership.branches.all())
    if len(assigned) == 1:
        return assigned[0]
    return ensure_default_branch(membership.school)
