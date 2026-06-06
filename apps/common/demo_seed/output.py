from .constants import (
    ADMIN_USER_EMAIL,
    CANDIDATE_USER_EMAIL,
    DEMO_PASSWORD,
    DEMO_USER_EMAIL,
    FRESH_USER_EMAIL,
    INSTRUCTOR_USER_EMAIL,
    MANAGER_USER_EMAIL,
    PERFECT_USER_EMAIL,
    SUPPORT_USER_EMAIL,
)


def write_demo_seed_summary(stdout, style, *, with_admin: bool):
    stdout.write(style.SUCCESS("Seeded local demo data."))
    stdout.write("\nDemo users:")
    stdout.write(
        f"- {DEMO_USER_EMAIL} / {DEMO_PASSWORD} - historia egzaminów, "
        "statystyki, aktywne błędy i warszawskie szkoły"
    )
    stdout.write(
        f"- {FRESH_USER_EMAIL} / {DEMO_PASSWORD} - puste konto do testów "
        "empty state"
    )
    stdout.write(
        f"- {PERFECT_USER_EMAIL} / {DEMO_PASSWORD} - zdany egzamin bez "
        "aktywnych błędów"
    )
    stdout.write(
        f"- {MANAGER_USER_EMAIL} / {DEMO_PASSWORD} - manager szkoły z pełnym "
        "dostępem do panelu"
    )
    stdout.write(
        f"- {INSTRUCTOR_USER_EMAIL} / {DEMO_PASSWORD} - instruktor z lekcjami "
        "i kursantami"
    )
    stdout.write(
        f"- {SUPPORT_USER_EMAIL} / {DEMO_PASSWORD} - pracownik biura z "
        "ograniczonymi uprawnieniami"
    )
    stdout.write(
        f"- {CANDIDATE_USER_EMAIL} / {DEMO_PASSWORD} - konto z oczekującym "
        "zgłoszeniem do szkoły"
    )
    if with_admin:
        stdout.write(
            f"- {ADMIN_USER_EMAIL} / {DEMO_PASSWORD} - konto administratora "
            "Django"
        )
    stdout.write(
        "\nStrefa kierowcy receives demo legal updates, educational materials "
        "and job offers."
    )
    stdout.write("\nRun again any time to reset demo users and their progress.")
