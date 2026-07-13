"""Reset (cleanup) of the synthetic school-workflow demo seed scenario.

Only rows explicitly registered via `apps.common.demo_seed.registry.register`
are ever considered eligible for deletion here. Real `DrivingSchool`,
`SchoolCourseOffer` and other non-synthetic rows are never touched, because
`delete_scenario` only ever operates on registry rows for the given scenario
key.
"""

from .registry import delete_scenario
from .schools import DEMO_MANAGED_SCHOOL_SLUG

# Object types created transitively by the synthetic school workflow that are
# NOT yet covered by the registry, and therefore survive a reset. Recorded
# here (and echoed in the command summary) so a human running the reset isn't
# misled into thinking cleanup is exhaustive.
KNOWN_RESET_GAPS = (
    "CoursePayment.enrollment is SET_NULL, not CASCADE: rows survive with "
    "enrollment=None instead of being removed.",
    "The payments-app checkout/order/transaction/refund/complaint/payout chain "
    "is not registered and is not removed.",
    "School-wide InstructorAvailabilitySlot rows (instructor=None) are not registered.",
    "UserNotification rows created during seeding are not registered.",
    "The background-layer fleet/instructor/student/lesson volume path is a "
    "separate creation path from create_demo_school_data and is not registered.",
)


def scenario_key_for_demo_school(demo_school_slug: str = DEMO_MANAGED_SCHOOL_SLUG) -> str:
    return f"demo:school:{demo_school_slug}"


def reset_demo_school_data(*, demo_school_slug: str = DEMO_MANAGED_SCHOOL_SLUG) -> int:
    """Delete registry-tracked synthetic rows for `demo_school_slug`.

    Safe to call when the scenario was never seeded (returns 0) and safe to
    call repeatedly (subsequent calls also return 0 once the scenario is
    empty).
    """
    return delete_scenario(scenario_key_for_demo_school(demo_school_slug))


def write_demo_school_reset_summary(stdout, style, *, demo_school_slug: str, deleted_count: int):
    scenario_key = scenario_key_for_demo_school(demo_school_slug)
    stdout.write(
        style.SUCCESS(
            f"Removed {deleted_count} registry-tracked synthetic object(s) for "
            f"scenario '{scenario_key}'."
        )
    )
    stdout.write(
        "Cascade-dependent rows (lessons, documents, exams, requirement status, "
        "instructor assignment history, instructor-linked availability/booking "
        "slots) were removed transitively via on_delete=CASCADE."
    )
    stdout.write(
        "\nReal DrivingSchool, SchoolCourseOffer and other non-synthetic rows for "
        "this school were never touched: only rows explicitly registered by the "
        "seeder are ever eligible for deletion."
    )
    stdout.write("\nKnown gaps NOT yet covered by this cleanup (tracked as future work):")
    for gap in KNOWN_RESET_GAPS:
        stdout.write(f"- {gap}")
