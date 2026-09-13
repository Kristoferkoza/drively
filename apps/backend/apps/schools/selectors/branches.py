from ..models import Branch, DrivingSchool


def get_school_branches(school):
    """The school's own structure, default first and then by name."""

    return Branch.objects.filter(school=school).order_by("-is_default", "name")


def lock_school_branch():
    """The rows a branch edit may claim, locked for the length of the write."""

    return Branch.objects.select_for_update()


def lock_school_settings():
    """The school row a settings write claims, locked so two saves settle in order."""

    return DrivingSchool.objects.select_for_update()
