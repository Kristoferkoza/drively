"""Reset of the synthetic school-workflow demo seed scenario.

Only rows registered through the seed registry are eligible for deletion, so a real school or offer is never touched.
"""

from .fresh_school import reset_demo_fresh_school
from .registry import delete_scenario
from .schools import DEMO_MANAGED_SCHOOL_SLUG


def scenario_key_for_demo_school(demo_school_slug: str = DEMO_MANAGED_SCHOOL_SLUG) -> str:
    return f"demo:school:{demo_school_slug}"


def reset_demo_school_data(*, demo_school_slug: str = DEMO_MANAGED_SCHOOL_SLUG) -> int:
    """Delete registry-tracked synthetic rows for `demo_school_slug`.

    Safe to call when the scenario was never seeded and safe to call repeatedly, returning 0 either way.
    """
    # The fresh school is registered here, but what people recorded in it since is not.
    reset_demo_fresh_school()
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
