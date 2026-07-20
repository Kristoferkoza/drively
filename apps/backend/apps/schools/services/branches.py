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
