from django.core.management.base import BaseCommand

from apps.common.db_scope import global_scope
from apps.schools.models import SchoolStaffMembership
from apps.schools.permissions import WORK_PERMISSION_LABELS
from apps.schools.services.membership import scope_contradictions


class Command(BaseCommand):
    """List memberships whose reach says "own rows" while a key reaches the school.

    QA-26 refuses that pair on every write, and this is the other half of the
    decision: whatever was written before the rule is found and named, never
    silently rewritten. Widening a person's reach or taking a key away is a
    decision the school makes on the access card, one membership at a time.
    """

    help = (
        "Lists staff memberships that combine the OWN data scope with a "
        "permission whose gate reaches the whole school. Exits with 1 when any exist."
    )

    def handle(self, *args, **options):
        # Every school at once is the point of the report, and the command runs
        # outside a request, where the tenant-scoped manager refuses an
        # undeclared read.
        with global_scope():
            memberships = (
                SchoolStaffMembership.objects.select_related("user", "school")
                .order_by("school__name", "user__email")
                .iterator()
            )
            found = 0
            for membership in memberships:
                keys = scope_contradictions(membership.permissions, membership.data_scope)
                if not keys:
                    continue
                found += 1
                labels = ", ".join(WORK_PERMISSION_LABELS[key] for key in keys)
                self.stdout.write(
                    f"{membership.school.name}: {membership.user.email} "
                    f"({membership.get_status_display()}) - {labels}"
                )

        if found:
            self.stdout.write(
                self.style.WARNING(
                    f"{found} membership(s) combine the OWN scope with a whole-school "
                    "permission. Widen the scope or take the permission away on the "
                    "access card; nothing was changed."
                )
            )
            raise SystemExit(1)
        self.stdout.write(self.style.SUCCESS("No membership contradicts its data scope."))
