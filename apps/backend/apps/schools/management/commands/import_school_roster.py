"""Import a school's learners, instructors or vehicles from CSV.
Dry run is the default and ``--apply`` the opt-in: a forgotten flag must leave the
database as it was, since an unwanted write costs far more than an unwanted preview.
"""

from pathlib import Path

from django.core.management.base import BaseCommand, CommandError

from apps.schools.models import DrivingSchool
from apps.schools.services.roster_import import (
    apply_instructor_import,
    apply_student_import,
    apply_vehicle_import,
    plan_instructor_import,
    plan_student_import,
    plan_vehicle_import,
)

# The option, its help, the noun the report names the file by, and the two steps.
KINDS = {
    "kursanci": (
        "Ścieżka do pliku CSV z kursantami.",
        "kursantów",
        plan_student_import,
        apply_student_import,
    ),
    "instruktorzy": (
        "Ścieżka do pliku CSV z instruktorami.",
        "instruktorów",
        plan_instructor_import,
        apply_instructor_import,
    ),
    "pojazdy": (
        "Ścieżka do pliku CSV z pojazdami.",
        "pojazdów",
        plan_vehicle_import,
        apply_vehicle_import,
    ),
}


class Command(BaseCommand):
    help = (
        "Wczytuje kursantów, instruktorów albo pojazdy szkoły z pliku CSV. "
        "Domyślnie tylko pokazuje, co by zrobił."
    )

    def add_arguments(self, parser):
        parser.add_argument("--school", required=True, help="Slug szkoły.")
        group = parser.add_mutually_exclusive_group(required=True)
        for kind, (help_text, *_steps) in KINDS.items():
            group.add_argument(f"--{kind}", help=help_text)
        parser.add_argument(
            "--apply",
            action="store_true",
            help="Zapisz zmiany. Bez tej flagi komenda niczego nie zapisuje.",
        )

    def handle(self, *args, **options):
        school = DrivingSchool.objects.filter(slug=options["school"]).first()
        if school is None:
            raise CommandError(f"Nie ma szkoły o slugu {options['school']}.")

        kind = next(kind for kind in KINDS if options[kind])
        _help_text, label, plan_import, apply_import = KINDS[kind]
        path = Path(options[kind])
        if not path.is_file():
            raise CommandError(f"Nie ma pliku {path}.")
        text = path.read_text(encoding="utf-8-sig")

        try:
            plan = plan_import(school, text)
        except ValueError as error:
            raise CommandError(str(error)) from error

        self.stdout.write(f"Szkoła: {school.name} ({school.slug}), plik {label}: {path.name}")
        self.stdout.write(f"  do utworzenia: {len(plan.to_create)}")
        self.stdout.write(f"  już w systemie, pomijam: {len(plan.already_present)}")

        for problem in plan.problems:
            self.stderr.write(f"  wiersz {problem.line} ({problem.key}): {problem.reason}")

        if not plan.is_applicable:
            raise CommandError(
                f"Plik ma {len(plan.problems)} błędnych wierszy. Nic nie zapisano, "
                "popraw je i uruchom ponownie."
            )

        if not options["apply"]:
            self.stdout.write(
                self.style.WARNING("Podgląd, nic nie zapisano. Dodaj --apply, żeby zapisać.")
            )
            return

        created = apply_import(school, plan)
        self.stdout.write(self.style.SUCCESS(f"Zapisano {created}."))
        if kind == "kursanci" and created:
            self.stdout.write(
                "Konta kursantów powstały bez zgód i bez hasła, więc nikt się nimi "
                "jeszcze nie zaloguje. Szkoła widzi ich w panelu od razu."
            )
