from .constants import (
    ADMIN_USER_EMAIL,
    CANDIDATE_USER_EMAIL,
    DEMO_PASSWORD,
    DEMO_USER_EMAIL,
    ENROLLED_USER_EMAIL,
    EXAM_READY_USER_EMAIL,
    FAILED_EXAM_USER_EMAIL,
    INSTRUCTOR_TWO_SCHOOLS_USER_EMAIL,
    INSTRUCTOR_USER_EMAIL,
    MANAGER_USER_EMAIL,
    NEW_USER_EMAIL,
    OWNER_USER_EMAIL,
    PAPERWORK_USER_EMAIL,
    PASSED_USER_EMAIL,
    PAYMENTS_STAFF_USER_EMAIL,
    SUPPORT_USER_EMAIL,
    THEORY_HEAVY_USER_EMAIL,
)


def write_demo_seed_summary(stdout, style, *, with_admin: bool):
    stdout.write(style.SUCCESS("Seeded local demo data."))
    stdout.write("\nDemo users:")
    stdout.write(
        f"- {NEW_USER_EMAIL} / {DEMO_PASSWORD} - nowe konto bez kursu, "
        "postępu teorii i płatności"
    )
    stdout.write(
        f"- {DEMO_USER_EMAIL} / {DEMO_PASSWORD} - historia egzaminów, "
        "statystyki, aktywne błędy i panel AUTOWERA"
    )
    stdout.write(
        f"- {THEORY_HEAVY_USER_EMAIL} / {DEMO_PASSWORD} - konto przygotowane "
        "pod duży postęp teorii"
    )
    stdout.write(
        f"- {ENROLLED_USER_EMAIL} / {DEMO_PASSWORD} - kursant zapisany na "
        "pierwszy kurs kat. B"
    )
    stdout.write(
        f"- {PAPERWORK_USER_EMAIL} / {DEMO_PASSWORD} - kursant przygotowany "
        "pod braki i poprawki dokumentów"
    )
    stdout.write(
        f"- {EXAM_READY_USER_EMAIL} / {DEMO_PASSWORD} - kursant przygotowany "
        "pod gotowość do egzaminu WORD"
    )
    stdout.write(
        f"- {FAILED_EXAM_USER_EMAIL} / {DEMO_PASSWORD} - kursant przygotowany "
        "pod niezdany egzamin i jazdy doszkalające"
    )
    stdout.write(
        f"- {PASSED_USER_EMAIL} / {DEMO_PASSWORD} - zdany egzamin bez aktywnych błędów"
    )
    stdout.write(
        f"- {OWNER_USER_EMAIL} / {DEMO_PASSWORD} - właściciel szkoły do "
        "scenariuszy operacyjnych"
    )
    stdout.write(
        f"- {MANAGER_USER_EMAIL} / {DEMO_PASSWORD} - manager szkoły z pełnym "
        "dostępem do panelu"
    )
    stdout.write(
        f"- {INSTRUCTOR_USER_EMAIL} / {DEMO_PASSWORD} - instruktor z lekcjami i kursantami"
    )
    stdout.write(
        f"- {INSTRUCTOR_TWO_SCHOOLS_USER_EMAIL} / {DEMO_PASSWORD} - instruktor "
        "przygotowany pod pracę w dwóch szkołach"
    )
    stdout.write(
        f"- {SUPPORT_USER_EMAIL} / {DEMO_PASSWORD} - pracownik biura z "
        "ograniczonymi uprawnieniami"
    )
    stdout.write(
        f"- {PAYMENTS_STAFF_USER_EMAIL} / {DEMO_PASSWORD} - staff płatności "
        "do reklamacji i ręcznych dostępów"
    )
    stdout.write(
        f"- {CANDIDATE_USER_EMAIL} / {DEMO_PASSWORD} - konto z oczekującym "
        "zgłoszeniem do szkoły"
    )
    if with_admin:
        stdout.write(
            f"- {ADMIN_USER_EMAIL} / {DEMO_PASSWORD} - konto administratora Django"
        )
    stdout.write(
        "\nStrefa kierowcy receives demo legal updates, educational materials "
        "and job offers."
    )
    stdout.write("\nRun again any time to reset demo users and their progress.")
