from apps.common.db_scope import global_scope
from apps.schools.models import (
    CourseDocument,
    CourseEnrollment,
    CourseExam,
    CoursePayment,
    DrivingLesson,
    DrivingSchool,
    SchoolReview,
    SchoolStaffMembership,
)

from .background.constants import (
    BACKGROUND_INSTRUCTOR_CATEGORIES,
    BACKGROUND_INSTRUCTOR_EMAIL_PREFIX,
    BACKGROUND_STUDENT_EMAIL_PREFIX,
)
from .constants import (
    ADMIN_USER_EMAIL,
    DEMO_MANAGED_SCHOOL_SLUG,
    DEMO_PASSWORD,
    DEMO_USER_EMAIL,
    FRESH_OWNER_USER_EMAIL,
)
from .fresh_school import DEMO_FRESH_SCHOOL_NAME
from .registry import count_scenario_by_model, live_scenario_ids, scenario_key_for_demo_school
from .schools import DEMO_SECONDARY_SCHOOL_NAME
from .theory import THEORY_HEAVY_CORRECT_ANSWERS, THEORY_HEAVY_WRONG_ANSWERS
from .users import DEMO_USER_SPECS


def _synthetic_school_counts(scenario_key: str) -> list[tuple[str, int]]:
    """Per-category live counts for the synthetic school workflow summary.

    Every count is live, so a repeated run does not double it, and the two models that cascade from an enrollment rather than carrying a registry row are counted through those enrollments, which leaves real records out.
    """
    enrollment_ids = live_scenario_ids(scenario_key, CourseEnrollment)
    return [
        ("kursanci (CourseEnrollment)", len(enrollment_ids)),
        (
            "kadra (SchoolStaffMembership)",
            count_scenario_by_model(scenario_key, SchoolStaffMembership),
        ),
        ("lekcje (DrivingLesson)", count_scenario_by_model(scenario_key, DrivingLesson)),
        (
            "dokumenty (CourseDocument)",
            CourseDocument.objects.filter(enrollment_id__in=enrollment_ids).count(),
        ),
        ("płatności (CoursePayment)", count_scenario_by_model(scenario_key, CoursePayment)),
        (
            "egzaminy (CourseExam)",
            CourseExam.objects.filter(enrollment_id__in=enrollment_ids).count(),
        ),
    ]


# Counts every seeded school, and runs after seed_demo_data has returned, so it
# needs its own declaration rather than inheriting one.
@global_scope()
def write_demo_seed_summary(
    stdout,
    style,
    *,
    with_admin: bool,
    with_synthetic_school_data: bool,
    with_synthetic_reviews: bool = False,
    demo_school_slug: str = DEMO_MANAGED_SCHOOL_SLUG,
):
    # The summary names the school the run seeded, whatever --demo-school or
    # --presentation asked for.
    school_name = (
        DrivingSchool.objects.filter(slug=demo_school_slug).values_list("name", flat=True).first()
        or demo_school_slug
    )
    stdout.write(style.SUCCESS("Seeded local demo data."))
    if with_synthetic_school_data or with_synthetic_reviews:
        stdout.write(
            style.WARNING(
                "Tryb: REAL + SYNTHETIC - aktywny opt-in synthetic school workflow "
                "dla prawdziwej szkoły demo."
            )
        )
    else:
        stdout.write(
            style.SUCCESS(
                "Tryb: REAL-only - żadne dane syntetyczne nie zostały dodane do "
                "prawdziwych szkół."
            )
        )
    stdout.write("\nDemo users:")
    placeholders = {
        "school": school_name,
        "secondary_school": DEMO_SECONDARY_SCHOOL_NAME,
        "correct_answers": THEORY_HEAVY_CORRECT_ANSWERS,
        "wrong_answers": THEORY_HEAVY_WRONG_ANSWERS,
    }
    for spec in DEMO_USER_SPECS:
        # The specs mix value types, so mypy reads every value as `object`.
        summary = str(spec["summary"]).format(**placeholders)
        stdout.write(f"- {spec['email']} / {DEMO_PASSWORD} - {summary}")
    if with_admin:
        stdout.write(f"- {ADMIN_USER_EMAIL} / {DEMO_PASSWORD} - konto administratora Django")
    stdout.write(
        "\nStrefa kierowcy receives demo legal updates, educational materials and job offers."
    )
    if with_synthetic_school_data:
        stdout.write(
            f"\n{school_name} and {DEMO_SECONDARY_SCHOOL_NAME} were enriched with synthetic "
            "school workflow: "
            "enrollments, staff, instructor assignments, lessons, documents, exams, "
            "announcements, join requests and vehicle operations."
        )
        stdout.write(
            f"\n{school_name} receives central course payment scenarios: successful "
            "payments, failed payment, pending retry, 3-D Secure action, refunds, "
            "complaints and provider-managed payouts."
        )
        stdout.write(
            f"\n{school_name} also includes a pending lesson proposal for {DEMO_USER_EMAIL} "
            "and a guaranteed self-service booking slot for the assigned instructor."
        )
        stdout.write(
            f"\n{DEMO_USER_EMAIL} has a two-message thread with the assigned instructor "
            "on the running category B course."
        )
        stdout.write(
            f"\n{DEMO_FRESH_SCHOOL_NAME} ({FRESH_OWNER_USER_EMAIL} / {DEMO_PASSWORD}) is a fresh "
            "synthetic school with an owner and nothing else: every panel list is empty."
        )
        stdout.write(
            f"\nBackground layer ({BACKGROUND_STUDENT_EMAIL_PREFIX}*/"
            f"{BACKGROUND_INSTRUCTOR_EMAIL_PREFIX}* w {school_name}) - stabilne "
            "persony i stany dla list, filtrów i dashboardu (SEED-004/SEED-005):"
        )
        stdout.write(
            "- kursant bez przypisanego instruktora - oczekuje na przydział "
            "instruktora i nie ma jeszcze zaplanowanych jazd"
        )
        stdout.write("- kurs zawieszony - status SUSPENDED niezależny od aktywności czasowej")
        stdout.write(
            "- pięć etapów postępu kursanta - nowy zapis bez jazd, teoria w "
            "trakcie, teoria zaliczona z pierwszymi jazdami, regularne jazdy "
            "w trakcie, praktyka zaliczona i gotowość do egzaminu"
        )
        stdout.write("- instruktor z małą dostępnością - pojedynczy, krótki termin w tygodniu")
        stdout.write("- instruktor mocno obłożony - niewiele terminów, niemal zawsze zajęte")
        stdout.write("- instruktor na urlopie - tygodniowy wyjątek niedostępności w grafiku")
        categories = sorted({code for codes in BACKGROUND_INSTRUCTOR_CATEGORIES for code in codes})
        stdout.write(
            f"- zróżnicowane kategorie uprawnień instruktorów tła (m.in. {', '.join(categories)}) "
            "zamiast jednej wspólnej kategorii B"
        )
        scenario_key = scenario_key_for_demo_school(demo_school_slug)
        stdout.write(
            f"\nZarejestrowane syntetyczne rekordy szkoły demo (scenario_key '{scenario_key}'):"
        )
        for label, count in _synthetic_school_counts(scenario_key):
            stdout.write(f"- {label}: {count}")
        stdout.write(
            "\nUWAGA: powyższe dane syntetyczne są w całości fikcyjne. Cały "
            "syntetyczny workflow szkoły (kursanci, kadra, lekcje, dokumenty, "
            "płatności, egzaminy i pozostałe zarejestrowane rekordy) jest w "
            "całości usuwalny przez --reset-demo-school-data."
        )
    else:
        stdout.write(
            f"\nReal-only run: no synthetic school workflow was added to {school_name} or "
            f"{DEMO_SECONDARY_SCHOOL_NAME}. Pass --with-synthetic-school-data to enrich them "
            "for demo."
        )
    if with_synthetic_reviews:
        review_count = count_scenario_by_model(
            scenario_key_for_demo_school(demo_school_slug), SchoolReview
        )
        stdout.write(f"\nZarejestrowane syntetyczne opinie (SchoolReview): {review_count}.")
        stdout.write(
            "\nThe demo school also received synthetic, clearly fictional reviews "
            "(public and pending) spread across many months. Pass "
            "--reset-demo-school-data to remove them again."
        )
    if not with_synthetic_school_data and not with_synthetic_reviews:
        stdout.write(
            f"\n0 syntetycznych rekordów zostało dodanych. Realne szkoły ({school_name}, "
            f"{DEMO_SECONDARY_SCHOOL_NAME}) pozostają całkowicie nietknięte."
        )
    stdout.write("\nRun again any time to reset demo users and their progress.")
