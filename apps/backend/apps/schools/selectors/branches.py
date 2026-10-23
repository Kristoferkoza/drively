from django.db.models import Count, Q

from ..models import Branch, DrivingSchool, SchoolStaffDataScope


def get_school_branches(school):
    """The school's own structure, default first and then by name, with its posted staff counted.

    Posted means pinned to the branch: a school-wide membership reaches every branch and would staff them all.
    """

    return (
        Branch.objects.filter(school=school)
        .annotate(
            staff_count=Count(
                "staff_memberships",
                filter=Q(staff_memberships__data_scope=SchoolStaffDataScope.BRANCHES),
            )
        )
        .order_by("-is_default", "name")
    )


def lock_school_branch():
    """The rows a branch edit may claim, locked for the length of the write."""

    return Branch.objects.select_for_update()


def lock_school_settings():
    """The school row a settings write claims, locked so two saves settle in order."""

    return DrivingSchool.objects.select_for_update()


def get_school_branches_by_uuid(school, uuids):
    """The branches a staff edit names, resolved inside the editor's own school.

    Resolved from the school rather than from the identifiers alone, so a request naming a stranger's branch posts nobody to it.
    """

    if not uuids:
        return Branch.objects.none()
    return Branch.objects.filter(school=school, uuid__in=uuids)


def get_active_branch_options(school):
    """The branches the access card offers when posting somebody to one.

    Active only: a closed branch is not somewhere to post a colleague, and an assignment made before it closed is a separate cleanup rather than something this list hides.
    """

    return (
        Branch.objects.filter(school=school, is_active=True).order_by("name").values("uuid", "name")
    )
