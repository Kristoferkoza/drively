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

from .constants import (
    ADMIN_USER_EMAIL,
    CANDIDATE_USER_EMAIL,
    DEMO_PASSWORD,
    DEMO_USER_EMAIL,
    ENROLLED_USER_EMAIL,
    EXAM_READY_USER_EMAIL,
    FAILED_EXAM_USER_EMAIL,
    FRESH_OWNER_USER_EMAIL,
    INSTRUCTOR_TWO_SCHOOLS_USER_EMAIL,
    INSTRUCTOR_USER_EMAIL,
    MANAGER_USER_EMAIL,
    NEW_USER_EMAIL,
    OWNER_USER_EMAIL,
    PAPERWORK_USER_EMAIL,
    PASSED_USER_EMAIL,
    PAYMENTS_STAFF_USER_EMAIL,
    RECONSENT_USER_EMAIL,
    SUPPORT_USER_EMAIL,
    THEORY_HEAVY_USER_EMAIL,
)
from .registry import count_scenario_by_model, live_scenario_ids
from .reset import scenario_key_for_demo_school
from .schools import DEMO_MANAGED_SCHOOL_SLUG


def _synthetic_school_counts(scenario_key: str) -> list[tuple[str, int]]:
    """Per-category live counts for the synthetic school workflow summary.

    Order matches how an operator scans the workflow: who is enrolled, who
    staffs the school, then what happens to them. All counts are *live* (they
    exclude orphaned registry rows, so a repeated seed run does not double
    them). CourseDocument and CourseExam are not registry-tracked themselves -
    they cascade from the registered enrollments - so they are
    counted through this scenario's synthetic enrollments, which keeps real
    user records on the real demo school out of the count.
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
    # The summary names the school the run actually seeded. It used to say
    # AUTOWERA whatever --demo-school or --presentation asked for, which reads
    # as a summary of somebody else's database.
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
    stdout.write(
        f"- {NEW_USER_EMAIL} / {DEMO_PASSWORD} - nowe konto bez kursu, postępu teorii i płatności"
    )
    stdout.write(
        f"- {RECONSENT_USER_EMAIL} / {DEMO_PASSWORD} - konto z zaległą zgodą na nową politykę "
        "prywatności, po zalogowaniu trafia na bramkę zgód"
    )
    stdout.write(
        f"- {DEMO_USER_EMAIL} / {DEMO_PASSWORD} - historia egzaminów, "
        "statystyki, aktywne błędy, propozycję jazdy, panel "
        f"{school_name} i przykładowe powiązanie Google"
    )
    stdout.write(
        f"- {THEORY_HEAVY_USER_EMAIL} / {DEMO_PASSWORD} - 1400 poprawnych "
        "i 50 błędnych odpowiedzi w historii teorii"
    )
    stdout.write(
        f"- {ENROLLED_USER_EMAIL} / {DEMO_PASSWORD} - pierwszy kurs kat. B, "
        "pierwsza lekcja zaplanowana i płatność do ponowienia"
    )
    stdout.write(
        f"- {PAPERWORK_USER_EMAIL} / {DEMO_PASSWORD} - kurs B automat "
        "z dokumentami do poprawy i anulowanym terminem wewnętrznym"
    )
    stdout.write(
        f"- {EXAM_READY_USER_EMAIL} / {DEMO_PASSWORD} - kursant po pełnym "
        "programie jazd, z zaliczoną teorią WORD i zaplanowaną praktyką"
    )
    stdout.write(
        f"- {FAILED_EXAM_USER_EMAIL} / {DEMO_PASSWORD} - kursant po nieudanym "
        "egzaminie praktycznym WORD i z pakietem jazd doszkalających"
    )
    stdout.write(
        f"- {PASSED_USER_EMAIL} / {DEMO_PASSWORD} - zakończony kurs kat. B, "
        "zdane egzaminy WORD i zdane egzaminy próbne bez aktywnych błędów"
    )
    stdout.write(
        f"- {OWNER_USER_EMAIL} / {DEMO_PASSWORD} - właścicielka {school_name} "
        "z pełnym dostępem, jazdami i podglądem operacji"
    )
    stdout.write(
        f"- {MANAGER_USER_EMAIL} / {DEMO_PASSWORD} - manager szkoły z pełnym dostępem do panelu"
    )
    stdout.write(
        f"- {INSTRUCTOR_USER_EMAIL} / {DEMO_PASSWORD} - instruktor z lekcjami i kursantami"
    )
    stdout.write(
        f"- {INSTRUCTOR_TWO_SCHOOLS_USER_EMAIL} / {DEMO_PASSWORD} - instruktor "
        f"aktywny w {school_name} i OSK Bulwar"
    )
    stdout.write(
        f"- {SUPPORT_USER_EMAIL} / {DEMO_PASSWORD} - pracownik biura z ograniczonymi uprawnieniami"
    )
    stdout.write(
        f"- {PAYMENTS_STAFF_USER_EMAIL} / {DEMO_PASSWORD} - staff płatności "
        "do reklamacji i ręcznych dostępów"
    )
    stdout.write(
        f"- {CANDIDATE_USER_EMAIL} / {DEMO_PASSWORD} - konto z oczekującym "
        "zgłoszeniem do szkoły i przykładowym powiązaniem Facebook"
    )
    if with_admin:
        stdout.write(f"- {ADMIN_USER_EMAIL} / {DEMO_PASSWORD} - konto administratora Django")
    stdout.write(
        "\nStrefa kierowcy receives demo legal updates, educational materials and job offers."
    )
    if with_synthetic_school_data:
        stdout.write(
            f"\n{school_name} and OSK Bulwar were enriched with synthetic school workflow: "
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
            f"\nOSK Czysta Karta ({FRESH_OWNER_USER_EMAIL} / {DEMO_PASSWORD}) is a fresh "
            "synthetic school with an owner and nothing else: every panel list is empty."
        )
        stdout.write(
            f"\nBackground layer (bg-student-*/bg-instr-* w {school_name}) - stabilne "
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
        stdout.write(
            "- zróżnicowane kategorie uprawnień instruktorów tła (m.in. A, A1, "
            "A2, B, B+E, C, C+E, D) zamiast jednej wspólnej kategorii B"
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
            "OSK Bulwar. Pass --with-synthetic-school-data to enrich them for demo."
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
            "\n0 syntetycznych rekordów zostało dodanych. Realne szkoły (AUTOWERA, "
            "OSK Bulwar) pozostają całkowicie nietknięte."
        )
    stdout.write("\nRun again any time to reset demo users and their progress.")
