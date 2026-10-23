"""Moving a school's existing learners and instructors in.

Two files with Polish headers, always dry run first, and one transaction: a file half applied leaves a roster nobody can tell from a real one. An imported learner agreed to nothing, so the account is created without consents (owner's ruling) and cannot sign in until it gives them.
"""

import csv
from dataclasses import dataclass, field
from datetime import date
from decimal import Decimal, InvalidOperation
from io import StringIO

from django.contrib.auth import get_user_model
from django.core.exceptions import ValidationError
from django.core.validators import validate_email
from django.db import transaction

from apps.common.db_scope import global_scope
from apps.licensing.models import LicenseCategory

from ..models import (
    CourseEnrollment,
    CourseEnrollmentSource,
    CourseEnrollmentStatus,
    SchoolStaffDataScope,
    SchoolStaffMembership,
    SchoolStaffMembershipStatus,
    SchoolVehicle,
    SchoolVehicleStatus,
    VehicleTransmission,
)
from ..permissions import INSTRUCTOR_WORK_PERMISSIONS
from ..presenters.vehicles import normalize_registration_number
from .branches import ensure_default_branch
from .documents import ensure_school_course_documents
from .student_enrollment import ensure_learner_account

STUDENT_COLUMNS = (
    "email",
    "imie",
    "nazwisko",
    "telefon",
    "kategoria",
    "data_rozpoczecia",
    "jazdy_odbyte",
    "teoria_odbyta",
)
INSTRUCTOR_COLUMNS = (
    "email",
    "imie",
    "nazwisko",
    "telefon",
    "kategorie",
    "numer_ewidencyjny",
)
VEHICLE_COLUMNS = (
    "numer_rejestracyjny",
    "marka",
    "model",
    "rok",
    "kategoria",
    "skrzynia",
    "przeglad_do",
    "oc_do",
)


@dataclass
class RowProblem:
    """One row that will not import, and the sentence explaining why."""

    line: int
    # What the office knows the row by: the e-mail, or the plate for a car.
    key: str
    reason: str


@dataclass
class ImportPlan:
    """What an import would do, before it does any of it."""

    to_create: list = field(default_factory=list)
    already_present: list = field(default_factory=list)
    problems: list = field(default_factory=list)

    @property
    def is_applicable(self) -> bool:
        """A file with one bad row is fixed and rerun, never half-applied.

        A partial roster is neither the old one nor the new one, and telling which rows landed means reading all of them.
        """
        return not self.problems


def _read_rows(text, columns):
    reader = csv.DictReader(StringIO(text))
    missing = [column for column in columns if column not in (reader.fieldnames or [])]
    if missing:
        raise ValueError(f"W pliku brakuje kolumn: {', '.join(missing)}.")
    # start=2 so the number matches what the office sees in a spreadsheet, where
    # row 1 is the header.
    return list(enumerate(reader, start=2))


def _clean_email(value):
    email = get_user_model().objects.normalize_email((value or "").strip())
    if not email:
        raise ValueError("Brak adresu e-mail.")
    try:
        validate_email(email)
    except ValidationError as error:
        raise ValueError("Adres e-mail jest niepoprawny.") from error
    return email


def _clean_date(value, *, column):
    raw = (value or "").strip()
    if not raw:
        raise ValueError(f"Kolumna {column} jest pusta.")
    try:
        return date.fromisoformat(raw)
    except ValueError as error:
        raise ValueError(f"Kolumna {column} nie jest datą w formacie RRRR-MM-DD.") from error


def _clean_decimal(value, *, column):
    raw = (value or "").strip().replace(",", ".")
    if not raw:
        return Decimal(0)
    try:
        return Decimal(raw)
    except InvalidOperation as error:
        raise ValueError(f"Kolumna {column} nie jest liczbą.") from error


def _clean_int(value, *, column):
    raw = (value or "").strip()
    if not raw:
        return 0
    if not raw.isdigit():
        raise ValueError(f"Kolumna {column} nie jest liczbą całkowitą.")
    return int(raw)


def _problem(line, key, error):
    return RowProblem(line=line, key=(key or "").strip(), reason=str(error))


def plan_student_import(school, text) -> ImportPlan:
    """Read the learner file and say what importing it would do."""
    plan = ImportPlan()
    seen = set()
    with global_scope():
        for line, row in _read_rows(text, STUDENT_COLUMNS):
            try:
                email = _clean_email(row["email"])
                if email in seen:
                    raise ValueError("Ten adres występuje w pliku drugi raz.")
                category = (row["kategoria"] or "").strip().upper()
                if not category:
                    raise ValueError("Kolumna kategoria jest pusta.")
                entry = {
                    "line": line,
                    "email": email,
                    "first_name": (row["imie"] or "").strip(),
                    "last_name": (row["nazwisko"] or "").strip(),
                    "phone": (row["telefon"] or "").strip(),
                    "category": category,
                    "started_at": _clean_date(row["data_rozpoczecia"], column="data_rozpoczecia"),
                    "practice_done": _clean_decimal(row["jazdy_odbyte"], column="jazdy_odbyte"),
                    "theory_done": _clean_int(row["teoria_odbyta"], column="teoria_odbyta"),
                    # Whole zloty, like the price beside it, and optional:
                    # files predate this column. Missing and empty both mean
                    # zero, while a value that is not a number is still refused.
                    "prepaid": _clean_int(
                        row.get("wplacono_wczesniej"), column="wplacono_wczesniej"
                    ),
                }
            except ValueError as error:
                plan.problems.append(_problem(line, row.get("email"), error))
                continue

            seen.add(email)
            already = CourseEnrollment.objects.filter(
                user__email__iexact=email, school=school, category=category
            ).exists()
            (plan.already_present if already else plan.to_create).append(entry)
    return plan


def plan_instructor_import(school, text) -> ImportPlan:
    """Read the instructor file and say what importing it would do."""
    plan = ImportPlan()
    seen = set()
    with global_scope():
        for line, row in _read_rows(text, INSTRUCTOR_COLUMNS):
            try:
                email = _clean_email(row["email"])
                if email in seen:
                    raise ValueError("Ten adres występuje w pliku drugi raz.")
                categories = [
                    part.strip().upper()
                    for part in (row["kategorie"] or "").split(";")
                    if part.strip()
                ]
                if not categories:
                    raise ValueError("Kolumna kategorie jest pusta.")
                entry = {
                    "line": line,
                    "email": email,
                    "first_name": (row["imie"] or "").strip(),
                    "last_name": (row["nazwisko"] or "").strip(),
                    "phone": (row["telefon"] or "").strip(),
                    "categories": categories,
                    "record_number": (row["numer_ewidencyjny"] or "").strip(),
                }
            except ValueError as error:
                plan.problems.append(_problem(line, row.get("email"), error))
                continue

            seen.add(email)
            already = SchoolStaffMembership.objects.filter(
                user__email__iexact=email, school=school
            ).exists()
            (plan.already_present if already else plan.to_create).append(entry)
    return plan


def _user_for(entry):
    """The account behind an imported row, reused when it already exists.

    The consent rule lives in `ensure_learner_account`, shared with the panel's enrolment path, because both create a learner who asked for nothing.
    """
    return ensure_learner_account(
        email=entry["email"],
        first_name=entry["first_name"],
        last_name=entry["last_name"],
        phone=entry["phone"],
    )


@transaction.atomic
def apply_student_import(school, plan: ImportPlan) -> int:
    """Create what the plan listed. Refuses a plan with problems in it."""
    if not plan.is_applicable:
        raise ValueError("Plik ma błędy, popraw je i uruchom import ponownie.")
    created = 0
    with global_scope():
        # Without this every imported learner was invisible to a branch-scoped
        # office member. A roster file covers the school, so the default branch
        # is the honest answer, resolved once rather than per row.
        branch = ensure_default_branch(school)
        for entry in plan.to_create:
            CourseEnrollment.objects.create(
                user=_user_for(entry),
                school=school,
                branch=branch,
                category=entry["category"],
                status=CourseEnrollmentStatus.ACTIVE,
                source=CourseEnrollmentSource.IMPORT,
                started_at=entry["started_at"],
                practice_done=entry["practice_done"],
                theory_done=entry["theory_done"],
                prepaid_before_import=entry["prepaid"],
            )
            created += 1
        if created:
            # Placeholder documents, inside the declaration block because a
            # command declares no scope and the tenant manager would refuse the
            # queryset. School-wide: an import is the one moment somebody is there.
            ensure_school_course_documents(school)
    return created


@transaction.atomic
def apply_instructor_import(school, plan: ImportPlan) -> int:
    """Create the memberships the plan listed."""
    if not plan.is_applicable:
        raise ValueError("Plik ma błędy, popraw je i uruchom import ponownie.")
    created = 0
    with global_scope():
        for entry in plan.to_create:
            SchoolStaffMembership.objects.create(
                user=_user_for(entry),
                school=school,
                categories=entry["categories"],
                instructor_record_number=entry["record_number"],
                permissions=dict(INSTRUCTOR_WORK_PERMISSIONS),
                # Imported instructors reach their own lessons and students;
                # widening anybody is a decision the school makes per person.
                data_scope=SchoolStaffDataScope.OWN,
                status=SchoolStaffMembershipStatus.ACTIVE,
            )
            created += 1
    return created


def _clean_optional_date(value, *, column):
    """A date the school may not have to hand.

    Blank is an answer here, because refusing a fleet row over a certificate still in a drawer sends the school back to typing; a wrong date is still refused.
    """
    raw = (value or "").strip()
    if not raw:
        return None
    return _clean_date(raw, column=column)


def _clean_choice(value, *, column, choices, default):
    raw = (value or "").strip().upper()
    if not raw:
        return default
    if raw not in choices:
        allowed = ", ".join(choices)
        raise ValueError(f"Kolumna {column} musi być jedną z: {allowed}.")
    return raw


def plan_vehicle_import(school, text) -> ImportPlan:
    """Read the fleet file and say what importing it would do.

    Keyed on the plate, the only column that identifies a car, so two rows sharing one are a mistake in the file rather than two cars.
    """
    plan = ImportPlan()
    seen = set()
    with global_scope():
        for line, row in _read_rows(text, VEHICLE_COLUMNS):
            try:
                plate = normalize_registration_number(row["numer_rejestracyjny"] or "")
                if not plate:
                    raise ValueError("Kolumna numer_rejestracyjny jest pusta.")
                if plate in seen:
                    raise ValueError("Ten numer rejestracyjny występuje w pliku drugi raz.")
                brand = (row["marka"] or "").strip()
                if not brand:
                    raise ValueError("Kolumna marka jest pusta.")
                category_code = (row["kategoria"] or "").strip().upper()
                category = LicenseCategory.objects.filter(code=category_code).first()
                if category is None:
                    raise ValueError(f"Nie ma kategorii prawa jazdy {category_code or '(pusto)'}.")
                entry = {
                    "line": line,
                    "plate": plate,
                    "brand": brand,
                    "model": (row["model"] or "").strip(),
                    "year": _clean_int(row["rok"], column="rok"),
                    "category": category,
                    "transmission": _clean_choice(
                        row["skrzynia"],
                        column="skrzynia",
                        choices=VehicleTransmission.values,
                        default=VehicleTransmission.MANUAL,
                    ),
                    "inspection_valid_until": _clean_optional_date(
                        row["przeglad_do"], column="przeglad_do"
                    ),
                    "insurance_valid_until": _clean_optional_date(row["oc_do"], column="oc_do"),
                }
                if not entry["year"]:
                    raise ValueError("Kolumna rok jest pusta.")
            except ValueError as error:
                plan.problems.append(_problem(line, row.get("numer_rejestracyjny"), error))
                continue

            seen.add(plate)
            already = SchoolVehicle.objects.filter(
                school=school, registration_number=plate
            ).exists()
            (plan.already_present if already else plan.to_create).append(entry)
    return plan


@transaction.atomic
def apply_vehicle_import(school, plan: ImportPlan) -> int:
    """Create the cars the plan listed."""
    if not plan.is_applicable:
        raise ValueError("Plik ma błędy, popraw je i uruchom import ponownie.")
    created = 0
    with global_scope():
        branch = ensure_default_branch(school)
        for entry in plan.to_create:
            SchoolVehicle.objects.create(
                school=school,
                branch=branch,
                brand=entry["brand"],
                model=entry["model"],
                year=entry["year"],
                registration_number=entry["plate"],
                license_category=entry["category"],
                transmission=entry["transmission"],
                status=SchoolVehicleStatus.ACTIVE,
                inspection_valid_until=entry["inspection_valid_until"],
                insurance_valid_until=entry["insurance_valid_until"],
            )
            created += 1
    return created
