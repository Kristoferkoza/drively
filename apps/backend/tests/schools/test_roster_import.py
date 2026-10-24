"""Importing a school's existing roster safely: it says what it will do first, refuses a file
with a bad row rather than applying half, and a second run duplicates nobody.
"""

from datetime import date
from decimal import Decimal
from io import StringIO

import pytest
from django.core.management import call_command
from django.core.management.base import CommandError

from apps.schools.models import (
    CourseEnrollment,
    CourseEnrollmentSource,
    SchoolStaffMembership,
    SchoolVehicle,
    SchoolVehicleStatus,
)
from apps.schools.services.branches import ensure_default_branch
from apps.schools.services.roster_import import (
    apply_instructor_import,
    apply_student_import,
    apply_vehicle_import,
    plan_instructor_import,
    plan_student_import,
    plan_vehicle_import,
)
from tests.helpers.schools import create_school, get_category
from tests.helpers.users import create_user

pytestmark = pytest.mark.django_db

STUDENT_HEADER = "email,imie,nazwisko,telefon,kategoria,data_rozpoczecia,jazdy_odbyte,teoria_odbyta"
INSTRUCTOR_HEADER = "email,imie,nazwisko,telefon,kategorie,numer_ewidencyjny"


def _students(*rows):
    return "\n".join([STUDENT_HEADER, *rows]) + "\n"


def _instructors(*rows):
    return "\n".join([INSTRUCTOR_HEADER, *rows]) + "\n"


def test_a_clean_file_is_reported_before_anything_is_written():
    school = create_school()

    plan = plan_student_import(
        school, _students("anna@example.com,Anna,Kowalska,600100200,B,2026-03-01,12.5,20")
    )

    assert [entry["email"] for entry in plan.to_create] == ["anna@example.com"]
    assert plan.is_applicable
    assert CourseEnrollment.objects.count() == 0


def test_applying_creates_the_learner_and_marks_where_they_came_from():
    school = create_school()
    plan = plan_student_import(
        school, _students("anna@example.com,Anna,Kowalska,600100200,B,2026-03-01,12.5,20")
    )

    assert apply_student_import(school, plan) == 1

    enrollment = CourseEnrollment.objects.get(school=school)
    assert enrollment.user.email == "anna@example.com"
    assert enrollment.category == "B"
    assert enrollment.started_at == date(2026, 3, 1)
    assert enrollment.practice_done == Decimal("12.5")
    assert enrollment.theory_done == 20
    # The attribution the leakage report reads, set by the server and never by
    # the school.
    assert enrollment.source == CourseEnrollmentSource.IMPORT


def test_an_imported_account_agrees_to_nothing_and_cannot_sign_in():
    """The whole reason the consent gate had to land first."""
    school = create_school()
    plan = plan_student_import(
        school, _students("anna@example.com,Anna,Kowalska,600100200,B,2026-03-01,0,0")
    )
    apply_student_import(school, plan)

    user = CourseEnrollment.objects.get(school=school).user
    assert user.has_usable_password() is False
    assert user.email_verified_at is None
    assert user.terms_accepted_version == ""
    assert user.privacy_accepted_version == ""


def test_a_file_with_one_bad_row_writes_nothing_at_all():
    school = create_school()

    plan = plan_student_import(
        school,
        _students(
            "anna@example.com,Anna,Kowalska,600100200,B,2026-03-01,10,20",
            "nie-adres,Piotr,Nowak,600100201,B,2026-03-01,0,0",
        ),
    )

    assert not plan.is_applicable
    assert [problem.line for problem in plan.problems] == [3]
    with pytest.raises(ValueError, match="Plik ma błędy"):
        apply_student_import(school, plan)
    assert CourseEnrollment.objects.count() == 0


@pytest.mark.parametrize(
    ("row", "expected"),
    [
        ("anna@example.com,Anna,K,600,,2026-03-01,0,0", "kategoria"),
        ("anna@example.com,Anna,K,600,B,wczoraj,0,0", "data_rozpoczecia"),
        ("anna@example.com,Anna,K,600,B,2026-03-01,dużo,0", "jazdy_odbyte"),
    ],
)
def test_each_bad_column_is_named_in_its_own_sentence(row, expected):
    """A report that says "row 4 is wrong" sends somebody reading eight columns."""
    plan = plan_student_import(create_school(), _students(row))

    assert expected in plan.problems[0].reason


def test_running_the_same_file_twice_does_not_duplicate_anybody():
    school = create_school()
    text = _students("anna@example.com,Anna,Kowalska,600100200,B,2026-03-01,10,20")
    apply_student_import(school, plan_student_import(school, text))

    second = plan_student_import(school, text)

    assert second.to_create == []
    assert [entry["email"] for entry in second.already_present] == ["anna@example.com"]
    assert CourseEnrollment.objects.count() == 1


def test_a_full_width_domain_is_the_learner_already_imported():
    school = create_school()
    row = "anna@{domain},Anna,Kowalska,600100200,B,2026-03-01,10,20"
    apply_student_import(
        school, plan_student_import(school, _students(row.format(domain="example.com")))
    )

    second = plan_student_import(school, _students(row.format(domain=chr(0xFF45) + "xample.com")))

    assert second.to_create == []
    assert [entry["email"] for entry in second.already_present] == ["anna@example.com"]


def test_a_learner_who_already_has_an_account_keeps_it():
    school = create_school()
    existing = create_user("anna@example.com")

    apply_student_import(
        school,
        plan_student_import(
            school, _students("anna@example.com,Anna,Kowalska,600100200,B,2026-03-01,0,0")
        ),
    )

    enrollment = CourseEnrollment.objects.get(school=school)
    assert enrollment.user == existing
    assert enrollment.user.has_usable_password() is True


def test_the_same_address_twice_in_one_file_is_a_problem_not_two_rows():
    plan = plan_student_import(
        create_school(),
        _students(
            "anna@example.com,Anna,Kowalska,600,B,2026-03-01,0,0",
            "ANNA@example.com,Anna,Kowalska,600,C,2026-03-01,0,0",
        ),
    )

    assert not plan.is_applicable
    assert "drugi raz" in plan.problems[0].reason


def test_a_missing_column_stops_the_file_rather_than_every_row():
    with pytest.raises(ValueError, match="brakuje kolumn"):
        plan_student_import(create_school(), "email,imie\nanna@example.com,Anna\n")


def test_instructors_arrive_as_active_staff_who_may_teach():
    school = create_school()
    plan = plan_instructor_import(
        school, _instructors("jan@example.com,Jan,Nowak,600100300,b+e; C,EWI-1")
    )

    assert apply_instructor_import(school, plan) == 1

    membership = SchoolStaffMembership.objects.get(school=school)
    assert membership.categories == ["B+E", "C"]
    assert membership.instructor_record_number == "EWI-1"
    assert membership.permissions["canTeachLessons"] is True


@pytest.mark.parametrize(
    ("plan_import", "apply_import", "text"),
    [
        (
            plan_student_import,
            apply_student_import,
            _students("anna@example.com,Anna,K,600,BE,2026-03-01,0,0"),
        ),
        (
            plan_instructor_import,
            apply_instructor_import,
            _instructors("jan@example.com,Jan,Nowak,600,B;BE,EWI-1"),
        ),
    ],
    ids=["students", "instructors"],
)
def test_a_licence_category_the_system_does_not_have_stops_the_row(plan_import, apply_import, text):
    """Clients read a category from a closed list, so one typo blanked the finances or lesson planning."""
    school = create_school()

    plan = plan_import(school, text)

    assert [problem.reason for problem in plan.problems] == ["Nie ma kategorii prawa jazdy BE."]
    with pytest.raises(ValueError, match="Plik ma błędy"):
        apply_import(school, plan)
    assert not CourseEnrollment.objects.filter(school=school).exists()
    assert not SchoolStaffMembership.objects.filter(school=school).exists()


def _run(tmp_path, school, text, *extra):
    path = tmp_path / "roster.csv"
    path.write_text(text, encoding="utf-8")
    out = StringIO()
    call_command(
        "import_school_roster",
        "--school",
        school.slug,
        "--kursanci",
        str(path),
        *extra,
        stdout=out,
        stderr=StringIO(),
    )
    return out.getvalue()


def test_the_command_writes_nothing_unless_asked(tmp_path):
    """The flag you forget has to be the harmless one."""
    school = create_school()

    output = _run(tmp_path, school, _students("anna@example.com,Anna,K,600,B,2026-03-01,0,0"))

    assert "do utworzenia: 1" in output
    assert "nic nie zapisano" in output
    assert CourseEnrollment.objects.count() == 0


def test_the_command_writes_when_asked(tmp_path):
    school = create_school()

    _run(tmp_path, school, _students("anna@example.com,Anna,K,600,B,2026-03-01,0,0"), "--apply")

    assert CourseEnrollment.objects.count() == 1


def test_the_command_refuses_a_file_with_a_bad_row_even_with_apply(tmp_path):
    school = create_school()

    with pytest.raises(CommandError, match="błędnych wierszy"):
        _run(tmp_path, school, _students("nie-adres,Anna,K,600,B,2026-03-01,0,0"), "--apply")

    assert CourseEnrollment.objects.count() == 0


def test_the_command_names_a_school_that_does_not_exist(tmp_path):
    path = tmp_path / "roster.csv"
    path.write_text(_students(), encoding="utf-8")

    with pytest.raises(CommandError, match="nie-ma-takiej"):
        call_command(
            "import_school_roster",
            "--school",
            "nie-ma-takiej",
            "--kursanci",
            str(path),
            stdout=StringIO(),
        )


VEHICLE_HEADER = "numer_rejestracyjny,marka,model,rok,kategoria,skrzynia,przeglad_do,oc_do"


def _vehicles(*rows):
    return "\n".join([VEHICLE_HEADER, *rows]) + "\n"


def _run_vehicles(tmp_path, school, text, *extra):
    path = tmp_path / "fleet.csv"
    path.write_text(text, encoding="utf-8")
    out = StringIO()
    call_command(
        "import_school_roster",
        "--school",
        school.slug,
        "--pojazdy",
        str(path),
        *extra,
        stdout=out,
        stderr=StringIO(),
    )
    return out.getvalue()


def test_a_clean_fleet_file_is_reported_before_anything_is_written():
    school = create_school()
    get_category("B")

    plan = plan_vehicle_import(
        school,
        _vehicles(
            "WX 12345,Toyota,Yaris,2022,B,MANUAL,2027-03-01,2027-01-31",
            "WX 54321,Skoda,Fabia,2021,B,AUTOMATIC,,",
        ),
    )

    assert [entry["plate"] for entry in plan.to_create] == ["WX 12345", "WX 54321"]
    assert plan.problems == []
    assert SchoolVehicle.objects.count() == 0


def test_a_car_the_school_already_has_is_skipped_rather_than_added_twice():
    """The plate is what a car is called, so it is what "already here" means."""
    school = create_school()
    category = get_category("B")
    SchoolVehicle.objects.create(
        school=school,
        branch=ensure_default_branch(school),
        brand="Toyota",
        model="Yaris",
        year=2022,
        registration_number="WX 12345",
        license_category=category,
    )

    plan = plan_vehicle_import(school, _vehicles("wx 12345,Toyota,Yaris,2022,B,MANUAL,,"))

    assert plan.to_create == []
    assert [entry["plate"] for entry in plan.already_present] == ["WX 12345"]


def test_a_plate_typed_with_a_double_space_is_the_car_the_form_saved():
    """The form saves single spaces, so a file typed "WX  12345" names the same car."""
    school = create_school()
    category = get_category("B")
    SchoolVehicle.objects.create(
        school=school,
        branch=ensure_default_branch(school),
        brand="Toyota",
        model="Yaris",
        year=2022,
        registration_number="WX 12345",
        license_category=category,
    )

    plan = plan_vehicle_import(school, _vehicles(" wx  12345 ,Toyota,Yaris,2022,B,MANUAL,,"))

    assert plan.to_create == []
    assert [entry["plate"] for entry in plan.already_present] == ["WX 12345"]


def test_an_imported_plate_is_saved_the_way_the_form_saves_it(tmp_path):
    school = create_school()
    get_category("B")

    apply_vehicle_import(
        school, plan_vehicle_import(school, _vehicles("wx   777,Skoda,Fabia,2021,B,,,"))
    )

    assert SchoolVehicle.objects.get(school=school).registration_number == "WX 777"


def test_the_same_plate_twice_in_one_file_is_a_mistake_in_the_file():
    school = create_school()
    get_category("B")

    plan = plan_vehicle_import(
        school,
        _vehicles(
            "WX 12345,Toyota,Yaris,2022,B,MANUAL,,",
            "WX 12345,Skoda,Fabia,2021,B,MANUAL,,",
        ),
    )

    assert len(plan.to_create) == 1
    assert "drugi raz" in plan.problems[0].reason
    assert plan.is_applicable is False


def test_a_licence_category_the_system_does_not_have_names_itself():
    school = create_school()
    get_category("B")

    plan = plan_vehicle_import(school, _vehicles("WX 12345,Toyota,Yaris,2022,ZZ,MANUAL,,"))

    assert "ZZ" in plan.problems[0].reason


def test_the_dates_a_school_has_not_found_yet_do_not_block_the_car():
    """Blank is an answer for a certificate, and a wrong date is still refused:
    a school may be looking for the inspection paper in a drawer.
    """
    school = create_school()
    get_category("B")

    plan = plan_vehicle_import(school, _vehicles("WX 12345,Toyota,Yaris,2022,B,,,"))
    assert plan.problems == []
    assert plan.to_create[0]["inspection_valid_until"] is None
    assert plan.to_create[0]["transmission"] == "MANUAL"

    bad = plan_vehicle_import(school, _vehicles("WX 99999,Toyota,Yaris,2022,B,,wczoraj,"))
    assert "przeglad_do" in bad.problems[0].reason


def test_an_unknown_gearbox_names_what_it_accepts():
    school = create_school()
    get_category("B")

    plan = plan_vehicle_import(school, _vehicles("WX 12345,Toyota,Yaris,2022,B,POLAUTOMAT,,"))

    assert "MANUAL" in plan.problems[0].reason


def test_applying_a_fleet_plan_creates_the_cars_it_listed():
    school = create_school()
    get_category("B")
    plan = plan_vehicle_import(
        school, _vehicles("WX 12345,Toyota,Yaris,2022,B,AUTOMATIC,2027-03-01,2027-01-31")
    )

    created = apply_vehicle_import(school, plan)

    assert created == 1
    car = SchoolVehicle.objects.get()
    assert car.registration_number == "WX 12345"
    assert car.transmission == "AUTOMATIC"
    assert car.status == SchoolVehicleStatus.ACTIVE
    assert car.inspection_valid_until == date(2027, 3, 1)
    assert car.branch == ensure_default_branch(school)


def test_running_the_same_fleet_file_twice_adds_nothing_the_second_time():
    school = create_school()
    get_category("B")
    text = _vehicles("WX 12345,Toyota,Yaris,2022,B,MANUAL,,")

    apply_vehicle_import(school, plan_vehicle_import(school, text))
    apply_vehicle_import(school, plan_vehicle_import(school, text))

    assert SchoolVehicle.objects.count() == 1


def test_the_fleet_command_writes_nothing_unless_asked(tmp_path):
    school = create_school()
    get_category("B")

    output = _run_vehicles(tmp_path, school, _vehicles("WX 12345,Toyota,Yaris,2022,B,MANUAL,,"))

    assert "pojazdów" in output
    assert "nic nie zapisano" in output
    assert SchoolVehicle.objects.count() == 0


def test_the_fleet_command_writes_when_asked(tmp_path):
    school = create_school()
    get_category("B")

    _run_vehicles(tmp_path, school, _vehicles("WX 12345,Toyota,Yaris,2022,B,MANUAL,,"), "--apply")

    assert SchoolVehicle.objects.count() == 1


def test_a_learner_arrives_with_what_they_already_paid():
    """The column is optional, and the amount is whole zloty and not a payment: that money went
    through the old system, and recording it as revenue would date it to the import.
    """
    school = create_school()

    plan = plan_student_import(
        school,
        "email,imie,nazwisko,telefon,kategoria,data_rozpoczecia,jazdy_odbyte,"
        "teoria_odbyta,wplacono_wczesniej\n"
        "anna@example.com,Anna,Kowalska,600,B,2026-03-01,10,30,1500\n",
    )
    apply_student_import(school, plan)

    enrollment = CourseEnrollment.objects.get()
    assert enrollment.prepaid_before_import == 1500
    assert not hasattr(enrollment, "payment") or enrollment.payment is None


def test_a_file_without_the_column_still_imports_and_owes_nothing():
    school = create_school()

    plan = plan_student_import(school, _students("anna@example.com,Anna,K,600,B,2026-03-01,0,0"))
    apply_student_import(school, plan)

    assert CourseEnrollment.objects.get().prepaid_before_import == 0


def test_an_amount_that_is_not_a_number_names_its_column():
    school = create_school()

    plan = plan_student_import(
        school,
        "email,imie,nazwisko,telefon,kategoria,data_rozpoczecia,jazdy_odbyte,"
        "teoria_odbyta,wplacono_wczesniej\n"
        "anna@example.com,Anna,Kowalska,600,B,2026-03-01,10,30,tysiac\n",
    )

    assert "wplacono_wczesniej" in plan.problems[0].reason
    assert plan.is_applicable is False
