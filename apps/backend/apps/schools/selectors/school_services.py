from ..models import SchoolService


def get_school_services(school):
    """The service catalogue as the panel lists it, in the school's own order."""

    return (
        SchoolService.objects.filter(school=school)
        .prefetch_related("categories")
        .order_by("sort_order", "name")
    )


def get_school_service(school):
    """One service of one school, with the categories the card shows."""

    return SchoolService.objects.filter(school=school).prefetch_related("categories")


def lock_school_service(school):
    """The rows a deactivation may claim, locked so two clicks settle in order."""

    return SchoolService.objects.select_for_update().filter(school=school)


def get_written_school_service(service_pk):
    """The service a write just saved, reloaded the way the response needs it."""

    return SchoolService.objects.prefetch_related("categories").get(pk=service_pk)


def get_public_course_addon_services():
    """The add-ons a public offer may carry, in the order the card lists them."""

    return (
        SchoolService.objects.filter(is_active=True, available_as_course_addon=True)
        .prefetch_related("categories")
        .order_by("sort_order", "name")
    )
