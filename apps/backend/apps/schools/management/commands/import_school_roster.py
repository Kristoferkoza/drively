"""Import a school's learners or instructors from CSV (L26-SUPPLY-02).

Dry run is the default and ``--apply`` is the opt-in, rather than the other way
round. A flag you forget should leave the database as it was, and on an import
the cost of the two mistakes is not symmetric: a preview nobody wanted costs a
few seconds, a write nobody wanted costs an afternoon of untangling a roster.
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


class Command(BaseCommand):
    help = (
        "Wczytuje kursantów albo instruktorów szkoły z pliku CSV. "
        "Domyślnie tylko pokazuje, co by zrobił."
    )

    def add_arguments(self, parser):
        parser.add_argument("--school", required=True, help="Slug szkoły.")
        group = parser.add_mutually_exclusive_group(required=True)
        group.add_argument("--kursanci", help="Ścieżka do pliku CSV z kursantami.")
        group.add_argument("--instruktorzy", help="Ścieżka do pliku CSV z instruktorami.")
        group.add_argument("--pojazdy", help="Ścieżka do pliku CSV z pojazdami.")
        parser.add_argument(
            "--apply",
            action="store_true",
            help="Zapisz zmiany. Bez tej flagi komenda niczego nie zapisuje.",
        )

    def handle(self, *args, **options):
        school = DrivingSchool.objects.filter(slug=options["school"]).first()
        if school is None:
            raise CommandError(f"Nie ma szkoły o slugu {options['school']}.")

        students = options["kursanci"]
        vehicles = options["pojazdy"]
        path = Path(students or options["instruktorzy"] or vehicles)
        if not path.is_file():
            raise CommandError(f"Nie ma pliku {path}.")
        text = path.read_text(encoding="utf-8-sig")

        try:
            if students:
                plan = plan_student_import(school, text)
            elif vehicles:
                plan = plan_vehicle_import(school, text)
            else:
                plan = plan_instructor_import(school, text)
        except ValueError as error:
            raise CommandError(str(error)) from error

        label = "kursantów" if students else "pojazdów" if vehicles else "instruktorów"
        self.stdout.write(f"Szkoła: {school.name} ({school.slug}), plik {label}: {path.name}")
        self.stdout.write(f"  do utworzenia: {len(plan.to_create)}")
        self.stdout.write(f"  już w systemie, pomijam: {len(plan.already_present)}")

        for problem in plan.problems:
            self.stderr.write(f"  wiersz {problem.line} ({problem.email}): {problem.reason}")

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

        if students:
            created = apply_student_import(school, plan)
        elif vehicles:
            created = apply_vehicle_import(school, plan)
        else:
            created = apply_instructor_import(school, plan)
        self.stdout.write(self.style.SUCCESS(f"Zapisano {created}."))
        if students and created:
            self.stdout.write(
                "Konta kursantów powstały bez zgód i bez hasła, więc nikt się nimi "
                "jeszcze nie zaloguje. Szkoła widzi ich w panelu od razu."
            )
