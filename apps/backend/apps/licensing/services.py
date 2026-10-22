from __future__ import annotations

import calendar
from dataclasses import dataclass
from datetime import date

from .models import LicenseCategory


@dataclass(frozen=True)
class ExistingLicenseInfo:
    category: str | None = None
    issued_at: date | None = None


# Combination categories: the base category is a condition for the licence and the state
# exam, not for starting training (schools run combined courses such as C with C+E), so its
# absence blocks canObtainLicense, never canStartCourse.
COURSE_START_ALLOWED_BEFORE_EXISTING_LICENSE = {"B+E", "C1+E", "C+E", "D1+E", "D+E"}


def can_start_course_before_existing_license(category: LicenseCategory) -> bool:
    return category.code in COURSE_START_ALLOWED_BEFORE_EXISTING_LICENSE


# First aid hours are part of the theory minimum, not added to it (§ 9 ust. 1 pkt 1; table in
# docs/research/2026-08-14-egzamin-teoretyczny-pl.md §4.1): AM 1h, other lecture categories 4h,
# C1/C/D1/D 0h (§ 5 ust. 4 credits B), combination categories 0h (no statutory theory minimum).
FIRST_AID_REQUIRED_HOURS_BY_CATEGORY = {
    "AM": 1,
    "A1": 4,
    "A2": 4,
    "A": 4,
    "B1": 4,
    "B": 4,
    "T": 4,
    "PT": 4,
    "C1": 0,
    "C": 0,
    "D1": 0,
    "D": 0,
    "B+E": 0,
    "C1+E": 0,
    "C+E": 0,
    "D1+E": 0,
    "D+E": 0,
}


def get_first_aid_required_hours(category_code: str) -> int:
    """Legal first aid minimum for a license category, in hours.

    Falls back to 0 (no claimed obligation) for a code the table above does
    not carry, rather than inventing a number the regulation never states.
    """
    return FIRST_AID_REQUIRED_HOURS_BY_CATEGORY.get(category_code, 0)


# (theory including first aid, practice) per § 9 ust. 1, from the same §4.1 table; trailer
# categories have no statutory theory minimum. A suggestion for a new offer, never enforced.
MINIMUM_COURSE_HOURS_BY_CATEGORY = {
    "AM": (6, 5),
    "A1": (30, 20),
    "A2": (30, 20),
    "A": (30, 20),
    "B1": (30, 30),
    "B": (30, 30),
    "T": (30, 20),
    "PT": (30, 30),
    "C1": (20, 20),
    "C": (20, 30),
    "D1": (20, 30),
    "D": (20, 60),
    "B+E": (0, 15),
    "C1+E": (0, 20),
    "C+E": (0, 25),
    "D1+E": (0, 20),
    "D+E": (0, 25),
}


def get_minimum_course_hours(category_code: str) -> tuple[int, int]:
    return MINIMUM_COURSE_HOURS_BY_CATEGORY.get(category_code, (0, 0))


def add_years(value: date, years: int) -> date:
    try:
        return value.replace(year=value.year + years)
    except ValueError:
        return value.replace(year=value.year + years, month=2, day=28)


def subtract_months(value: date, months: int) -> date:
    month_index = value.month - 1 - months
    year = value.year + month_index // 12
    month = month_index % 12 + 1
    day = min(value.day, calendar.monthrange(year, month)[1])
    return date(year, month, day)


def has_existing_license_for_years(
    existing_license: ExistingLicenseInfo | None,
    required_category: str,
    min_years: int | None,
    today: date,
) -> bool:
    if not required_category:
        return True
    if not existing_license or existing_license.category != required_category:
        return False
    if min_years is None:
        return True
    if not existing_license.issued_at:
        return False
    return add_years(existing_license.issued_at, min_years) <= today


def resolve_required_age(
    category: LicenseCategory,
    existing_license: ExistingLicenseInfo | None,
    today: date,
) -> tuple[int, list[str]]:
    notes: list[str] = []

    if category.alternative_min_age_years:
        required_category = category.alternative_requires_existing_license_category
        min_years = category.alternative_existing_license_min_years
        if has_existing_license_for_years(existing_license, required_category, min_years, today):
            if required_category:
                notes.append(
                    f"Zastosowano niższy próg wieku: {category.alternative_min_age_years} lat, "
                    f"bo kandydat spełnia warunek posiadania kat. {required_category}."
                )
            return category.alternative_min_age_years, notes

    return category.min_age_years, notes


@dataclass(frozen=True)
class _AgeRule:
    status: str
    eligible_from: date | None
    license_age_date: date | None
    can_start_course: bool
    can_obtain_license: bool
    requires_guardian_consent: bool
    # A category still to be held before the licence, which does not block the course.
    deferred_existing_category: str | None = None


def _age_rule(
    category: LicenseCategory,
    birth_date: date | None,
    required_age_years: int,
    today: date,
    existing_license: ExistingLicenseInfo | None,
) -> _AgeRule:
    if birth_date is None:
        return _AgeRule("MISSING_BIRTH_DATE", None, None, False, False, False)

    license_age_date = add_years(birth_date, required_age_years)
    eligible_from = subtract_months(license_age_date, category.course_start_offset_months)
    can_start_course = today >= eligible_from
    can_obtain_license = today >= license_age_date
    is_under_18 = today < add_years(birth_date, 18)
    requires_guardian_consent = category.requires_guardian_consent_under_18 and is_under_18

    status = "NOT_ELIGIBLE"
    if can_obtain_license:
        status = "CAN_OBTAIN_LICENSE"
    elif can_start_course and requires_guardian_consent:
        status = "CAN_START_WITH_GUARDIAN_CONSENT"
    elif can_start_course:
        status = "CAN_START_COURSE"

    required_existing_category = category.requires_existing_license_category
    missing_existing_license = required_existing_category and not has_existing_license_for_years(
        existing_license,
        required_existing_category,
        category.existing_license_min_years,
        today,
    )
    deferred_existing_category = None
    if missing_existing_license:
        can_obtain_license = False
        if can_start_course_before_existing_license(category):
            if status == "CAN_OBTAIN_LICENSE":
                status = "CAN_START_COURSE"
            deferred_existing_category = required_existing_category
        else:
            status = "REQUIRES_EXISTING_LICENSE"
            can_start_course = False

    return _AgeRule(
        status,
        eligible_from,
        license_age_date,
        can_start_course,
        can_obtain_license,
        requires_guardian_consent,
        deferred_existing_category,
    )


def _required_documents(category: LicenseCategory) -> list[str]:
    documents = [
        "wniosek o wydanie prawa jazdy",
        "orzeczenie lekarskie",
        "aktualne zdjęcie",
        "dowód osobisty albo paszport",
        "numer PKK",
    ]
    if category.requires_psychological_certificate:
        documents.append("orzeczenie psychologiczne")
    if category.requires_existing_license_category:
        documents.append(
            f"kopia dotychczasowego prawa jazdy kat. {category.requires_existing_license_category}"
        )
    return documents


def _legal_notes(
    category: LicenseCategory, age_notes: list[str], deferred_existing_category: str | None
) -> list[str]:
    category_notes = (
        category.legal_note,
        category.underage_restriction_note,
        category.professional_qualification_note,
    )
    notes = [
        *age_notes,
        *filter(None, category_notes),
        "Kurs i egzamin można rozpocząć najwcześniej 3 miesiące przed osiągnięciem wymaganego wieku.",
    ]
    if deferred_existing_category:
        notes.append(
            f"Kat. {deferred_existing_category} będzie wymagana przed uzyskaniem uprawnień, "
            "ale nie blokuje rozpoczęcia szkolenia w tej kategorii."
        )
    return notes


def build_eligibility(
    category: LicenseCategory,
    birth_date: date | None,
    *,
    today: date,
    existing_license: ExistingLicenseInfo | None = None,
) -> dict:
    required_age_years, age_notes = resolve_required_age(category, existing_license, today)
    rule = _age_rule(category, birth_date, required_age_years, today, existing_license)
    return {
        "status": rule.status,
        "minAgeYears": required_age_years,
        "eligibleFrom": rule.eligible_from,
        "licenseAgeDate": rule.license_age_date,
        "canStartCourse": rule.can_start_course,
        "canObtainLicense": rule.can_obtain_license,
        "requiresGuardianConsent": rule.requires_guardian_consent,
        "requiresMedicalCertificate": category.requires_medical_certificate,
        "requiresPsychologicalCertificate": category.requires_psychological_certificate,
        "requiresExistingLicenseCategory": category.requires_existing_license_category or None,
        "requiredDocuments": _required_documents(category),
        "legalNotes": _legal_notes(category, age_notes, rule.deferred_existing_category),
    }
