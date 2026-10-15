"""The statutory gate on the certificate (art. 27 ust. 4-5): 80% of theory classes, full
practical training and a passed internal exam, signed by the manager. Unmet conditions
refuse the issue and leave a trace.
"""

from datetime import date, timedelta
from decimal import Decimal

import pytest
from django.utils import timezone

from apps.schools.models import (
    CourseRequirementStatus,
    TheoryAttendance,
    TheoryAttendanceStatus,
    TheorySession,
    TrainingCompletionCertificate,
    TrainingCompletionCertificateRefusal,
)
from apps.schools.permissions import (
    EMPTY_WORK_PERMISSIONS,
    INSTRUCTOR_WORK_PERMISSIONS,
    MANAGER_WORK_PERMISSIONS,
    OFFICE_WORK_PERMISSIONS,
)
from apps.schools.selectors.theory import THEORY_COUNTER_SOURCE_LABEL
from apps.schools.services.completion_certificates import evaluate_completion_eligibility
from apps.users.services.anonymization import anonymize_user
from tests.helpers.api import authenticated_client
from tests.helpers.schools import (
    create_enrollment,
    create_membership,
    create_school,
    create_user,
)

pytestmark = pytest.mark.django_db

CURRENT_YEAR = timezone.localdate().year

CERTIFICATE_URL = "/api/v1/schools/memberships/{uuid}/students/{enrollment}/completion-certificate/"
DOCUMENT_URL = (
    "/api/v1/schools/memberships/{uuid}/students/{enrollment}" "/completion-certificate/document/"
)


def _enrollment(
    school,
    *,
    slug="ready",
    theory_done=30,
    theory_required=30,
    practice_done="30.00",
    practice_required="30.00",
    internal_theory=True,
    internal_practical=True,
    theory_passed_in_word=False,
):
    enrollment = create_enrollment(
        user=create_user(f"cert-student-{slug}@example.com", first_name="Lena", last_name="K"),
        school=school,
        category="B",
        course_label="Standardowy",
        status="ACTIVE",
        started_at=date(2026, 1, 10),
        theory_done=theory_done,
        theory_required=theory_required,
        practice_done=Decimal(practice_done),
        practice_required=Decimal(practice_required),
    )
    CourseRequirementStatus.objects.create(
        enrollment=enrollment,
        internal_theory_exam_passed=internal_theory,
        internal_practical_exam_passed=internal_practical,
        theory_passed_in_word=theory_passed_in_word,
    )
    return enrollment


def _staff_client(school, permissions, slug):
    user = create_user(f"cert-{slug}@example.com")
    create_membership(user, school, permissions)
    return authenticated_client(user)


def _issue(client, school, enrollment):
    return client.post(
        CERTIFICATE_URL.format(uuid=school.uuid, enrollment=enrollment.uuid),
        {},
        format="json",
    )


def test_manager_issues_a_certificate_when_every_condition_is_met():
    school = create_school("OSK Zaświadczenia")
    enrollment = _enrollment(school)
    client = _staff_client(school, MANAGER_WORK_PERMISSIONS, "manager")

    response = _issue(client, school, enrollment)

    assert response.status_code == 201
    assert response.data["certificate"]["number"] == f"1/{CURRENT_YEAR}"
    assert response.data["eligible"] is True
    certificate = TrainingCompletionCertificate.objects.get(enrollment=enrollment)
    assert certificate.requirements_snapshot["theoryAttendancePercent"] == 100
    assert not TrainingCompletionCertificateRefusal.objects.exists()


@pytest.mark.parametrize(
    ("case", "overrides", "missing_key"),
    [
        ("teoria-ponizej-80", {"theory_done": 23, "theory_required": 30}, "theory_attendance"),
        (
            "niepelna-praktyka",
            {"practice_done": "29.00", "practice_required": "30.00"},
            "practice_completed",
        ),
        ("brak-teorii-wewnetrznej", {"internal_theory": False}, "internal_exam_passed"),
        ("brak-praktyki-wewnetrznej", {"internal_practical": False}, "internal_exam_passed"),
    ],
)
def test_each_unmet_condition_refuses_and_leaves_a_trace(case, overrides, missing_key):
    school = create_school(f"OSK Odmowa {case}")
    enrollment = _enrollment(school, slug=case, **overrides)
    client = _staff_client(school, MANAGER_WORK_PERMISSIONS, "manager")

    response = _issue(client, school, enrollment)

    assert response.status_code == 400
    assert not TrainingCompletionCertificate.objects.filter(enrollment=enrollment).exists()
    refusal = TrainingCompletionCertificateRefusal.objects.get(enrollment=enrollment)
    assert missing_key in refusal.missing_requirements
    assert refusal.requirements_snapshot["theoryRequired"]


def test_certificate_snapshot_reports_practice_hours_above_the_plan():
    """Package hours credited on top of the course plan must
    not be lost in the certificate's own practice snapshot."""
    school = create_school("OSK Zaświadczenia Pakiet")
    enrollment = _enrollment(
        school, slug="pakiet", practice_done="40.00", practice_required="30.00"
    )
    client = _staff_client(school, MANAGER_WORK_PERMISSIONS, "manager-pakiet")

    response = _issue(client, school, enrollment)

    assert response.status_code == 201
    assert response.data["eligible"] is True
    assert response.data["snapshot"]["practiceDone"] == "40.00"


def test_a_theory_attendance_of_exactly_80_percent_is_enough():
    """The act says "co najmniej 80%", so the boundary belongs inside the gate."""
    school = create_school("OSK Próg")
    enrollment = _enrollment(school, theory_done=24, theory_required=30)
    client = _staff_client(school, MANAGER_WORK_PERMISSIONS, "manager")

    response = _issue(client, school, enrollment)

    assert response.status_code == 201
    assert response.data["snapshot"]["theoryAttendancePercent"] == 80


def _mark_theory_attendance(school, enrollment, *, present_sessions, hours_each=3):
    """Record ``present_sessions`` theory classes of ``hours_each`` hours,
    all attended, so the enrollment carries a real attendance register."""
    starts_at = timezone.now()
    for offset in range(present_sessions):
        session = TheorySession.objects.create(
            school=school,
            topic="Znaki drogowe",
            location="Sala 1",
            starts_at=starts_at + timedelta(days=offset),
            ends_at=starts_at + timedelta(days=offset, hours=hours_each),
        )
        TheoryAttendance.objects.create(
            session=session,
            enrollment=enrollment,
            status=TheoryAttendanceStatus.PRESENT,
        )


def test_two_recorded_theory_classes_do_not_satisfy_the_threshold_against_the_plan():
    """The act's 80% is measured against ``theory_required``, the course's planned hours,
    not against the classes the register happens to hold.
    """
    school = create_school("OSK Dwa Zajecia")
    enrollment = _enrollment(school, theory_done=0, theory_required=30)
    _mark_theory_attendance(school, enrollment, present_sessions=2)
    client = _staff_client(school, MANAGER_WORK_PERMISSIONS, "manager")

    response = _issue(client, school, enrollment)

    assert response.status_code == 400
    refusal = TrainingCompletionCertificateRefusal.objects.get(enrollment=enrollment)
    assert "theory_attendance" in refusal.missing_requirements
    assert refusal.requirements_snapshot["theoryAttendancePercent"] == 20


def test_theory_attendance_reaching_80_percent_of_the_plan_is_enough():
    """The counterpart of the regression above: a student who genuinely
    attended 80% of the course's planned theory hours clears the gate, even
    though the register only ever marks the classes actually held so far."""
    school = create_school("OSK Realizacja Planu")
    enrollment = _enrollment(school, theory_done=0, theory_required=30)
    _mark_theory_attendance(school, enrollment, present_sessions=8)
    client = _staff_client(school, MANAGER_WORK_PERMISSIONS, "manager-plan")

    response = _issue(client, school, enrollment)

    assert response.status_code == 201
    assert response.data["snapshot"]["theoryAttendancePercent"] == 80


def test_without_an_attendance_register_the_certificate_names_the_school_counter():
    """With no register the 100% is the school's own counter, and both the
    issued snapshot and the print say so instead of standing alone."""
    school = create_school("OSK Licznik")
    enrollment = _enrollment(school, slug="licznik")
    client = _staff_client(school, MANAGER_WORK_PERMISSIONS, "manager-licznik")

    evaluation = evaluate_completion_eligibility(enrollment)
    response = _issue(client, school, enrollment)
    document = client.get(DOCUMENT_URL.format(uuid=school.uuid, enrollment=enrollment.uuid))

    assert evaluation["snapshot"]["theorySourceLabel"] == THEORY_COUNTER_SOURCE_LABEL
    assert response.status_code == 201
    assert response.data["snapshot"]["theorySourceLabel"] == THEORY_COUNTER_SOURCE_LABEL
    assert document.data["training"]["theoryAttendancePercent"] == 100
    assert document.data["training"]["theorySourceLabel"] == THEORY_COUNTER_SOURCE_LABEL


def test_with_an_attendance_register_the_certificate_needs_no_source_label():
    school = create_school("OSK Lista Obecnosci")
    enrollment = _enrollment(school, slug="lista", theory_done=0)
    _mark_theory_attendance(school, enrollment, present_sessions=10)
    client = _staff_client(school, MANAGER_WORK_PERMISSIONS, "manager-lista")

    _issue(client, school, enrollment)
    document = client.get(DOCUMENT_URL.format(uuid=school.uuid, enrollment=enrollment.uuid))

    assert evaluate_completion_eligibility(enrollment)["snapshot"]["theorySourceLabel"] == ""
    assert document.data["training"]["theorySourceLabel"] == ""


def test_a_certificate_issued_before_the_label_still_names_its_source():
    """The print reads the frozen class count, so an older snapshot needs no backfill."""
    school = create_school("OSK Stara Migawka")
    enrollment = _enrollment(school, slug="stara")
    client = _staff_client(school, MANAGER_WORK_PERMISSIONS, "manager-stara")
    _issue(client, school, enrollment)
    certificate = TrainingCompletionCertificate.objects.get(enrollment=enrollment)
    certificate.requirements_snapshot.pop("theorySourceLabel")
    certificate.save(update_fields=["requirements_snapshot"])

    document = client.get(DOCUMENT_URL.format(uuid=school.uuid, enrollment=enrollment.uuid))

    assert document.data["training"]["theorySourceLabel"] == THEORY_COUNTER_SOURCE_LABEL


def test_the_certificate_states_first_aid_hours_beside_theory():
    school = create_school("OSK Pierwsza Pomoc")
    enrollment = _enrollment(school, slug="pomoc", theory_done=26, theory_required=26)
    enrollment.first_aid_done = 4
    enrollment.first_aid_required = 4
    enrollment.save(update_fields=["first_aid_done", "first_aid_required"])
    client = _staff_client(school, MANAGER_WORK_PERMISSIONS, "manager-pomoc")

    response = _issue(client, school, enrollment)
    document = client.get(DOCUMENT_URL.format(uuid=school.uuid, enrollment=enrollment.uuid))

    assert response.status_code == 201
    assert response.data["snapshot"]["theoryRequired"] == "26"
    assert response.data["snapshot"]["firstAidDone"] == "4"
    assert response.data["snapshot"]["firstAidRequired"] == "4"
    assert document.data["training"]["theoryHours"] == "26"
    assert document.data["training"]["firstAidHours"] == "4"


def test_a_certificate_issued_before_first_aid_hours_prints_none():
    """A frozen snapshot is not backfilled, so the print leaves first aid out."""
    school = create_school("OSK Stara Pomoc")
    enrollment = _enrollment(school, slug="stara-pomoc")
    client = _staff_client(school, MANAGER_WORK_PERMISSIONS, "manager-stara-pomoc")
    _issue(client, school, enrollment)
    certificate = TrainingCompletionCertificate.objects.get(enrollment=enrollment)
    certificate.requirements_snapshot.pop("firstAidDone")
    certificate.save(update_fields=["requirements_snapshot"])

    document = client.get(DOCUMENT_URL.format(uuid=school.uuid, enrollment=enrollment.uuid))

    assert document.data["training"]["firstAidHours"] == ""


def test_a_school_cannot_waive_the_internal_exam_through_its_own_checklist():
    """``internal_exam_required=False`` governs the school's readiness checklist;
    a school setting does not waive a statutory condition."""
    school = create_school("OSK Bez Egzaminu")
    enrollment = _enrollment(school, internal_theory=False, internal_practical=False)
    enrollment.requirement_status.internal_exam_required = False
    enrollment.requirement_status.save(update_fields=["internal_exam_required"])
    client = _staff_client(school, MANAGER_WORK_PERMISSIONS, "manager")

    response = _issue(client, school, enrollment)

    assert response.status_code == 400
    assert TrainingCompletionCertificateRefusal.objects.filter(enrollment=enrollment).exists()


def test_the_certificate_is_issued_once():
    school = create_school("OSK Duplikat")
    enrollment = _enrollment(school)
    client = _staff_client(school, MANAGER_WORK_PERMISSIONS, "manager")

    first = _issue(client, school, enrollment)
    second = _issue(client, school, enrollment)

    assert first.status_code == 201
    assert second.status_code == 400
    assert TrainingCompletionCertificate.objects.filter(enrollment=enrollment).count() == 1


def test_numbers_run_in_sequence_within_the_school_and_year():
    school = create_school("OSK Numeracja")
    first_enrollment = _enrollment(school, slug="a")
    second_enrollment = _enrollment(school, slug="b")
    client = _staff_client(school, MANAGER_WORK_PERMISSIONS, "manager")

    first = _issue(client, school, first_enrollment)
    second = _issue(client, school, second_enrollment)

    assert first.data["certificate"]["number"] == f"1/{CURRENT_YEAR}"
    assert second.data["certificate"]["number"] == f"2/{CURRENT_YEAR}"


def test_the_front_desk_reads_the_state_but_does_not_sign():
    """Art. 27: the school manager signs. Office sees the state, cannot issue."""
    school = create_school("OSK Biuro Zaświadczenia")
    enrollment = _enrollment(school)
    client = _staff_client(school, OFFICE_WORK_PERMISSIONS, "office")

    state = client.get(CERTIFICATE_URL.format(uuid=school.uuid, enrollment=enrollment.uuid))
    issue = _issue(client, school, enrollment)

    assert state.status_code == 200
    assert state.data["eligible"] is True
    assert issue.status_code == 403
    assert not TrainingCompletionCertificate.objects.exists()


def test_a_finance_only_membership_cannot_issue_a_certificate():
    """Holding ``canManageFinances`` does not make a member the manager who signs;
    ``canManageStudents`` only lets the request reach ``_may_issue``.
    """
    school = create_school("OSK Finanse Bez Zaswiadczenia")
    enrollment = _enrollment(school)
    finance_only = {
        **EMPTY_WORK_PERMISSIONS,
        "canManageStudents": True,
        "canManageFinances": True,
    }
    client = _staff_client(school, finance_only, "finance-only")

    response = _issue(client, school, enrollment)

    assert response.status_code == 403
    assert not TrainingCompletionCertificate.objects.exists()


def test_a_membership_with_only_the_explicit_permission_can_issue_a_certificate():
    """The counterpart of the regression above: the explicit key is sufficient
    on its own, no other manager-shaped permission is required."""
    school = create_school("OSK Tylko Podpis")
    enrollment = _enrollment(school)
    signer_only = {
        **EMPTY_WORK_PERMISSIONS,
        "canManageStudents": True,
        "canSignCompletionCertificate": True,
    }
    client = _staff_client(school, signer_only, "signer-only")

    response = _issue(client, school, enrollment)

    assert response.status_code == 201
    assert TrainingCompletionCertificate.objects.filter(enrollment=enrollment).exists()


def test_an_instructor_cannot_reach_another_instructors_student():
    school = create_school("OSK Scope Zaświadczenia")
    enrollment = _enrollment(school)
    client = _staff_client(school, INSTRUCTOR_WORK_PERMISSIONS, "instructor")

    response = client.get(CERTIFICATE_URL.format(uuid=school.uuid, enrollment=enrollment.uuid))

    assert response.status_code == 404


def test_the_state_lists_every_statutory_condition():
    school = create_school("OSK Stan Przesłanek")
    enrollment = _enrollment(school, theory_done=10, theory_required=30)
    client = _staff_client(school, MANAGER_WORK_PERMISSIONS, "manager")

    response = client.get(CERTIFICATE_URL.format(uuid=school.uuid, enrollment=enrollment.uuid))

    assert response.status_code == 200
    assert response.data["eligible"] is False
    keys = {item["key"]: item["met"] for item in response.data["requirements"]}
    assert keys == {
        "theory_attendance": False,
        "practice_completed": True,
        "internal_exam_passed": True,
    }
    assert response.data["certificate"] is None


def test_art23a_exemption_issues_a_certificate_without_theory_attendance_or_internal_theory_exam():
    """A passed state theory exam exempts the student from the
    80% attendance condition and from the internal exam's theory part, by
    force of art. 23a, no theory hours or internal theory exam needed."""
    school = create_school("OSK Zwolnienie 23a")
    enrollment = _enrollment(
        school,
        slug="zwolnienie",
        theory_done=0,
        theory_required=26,
        internal_theory=False,
        theory_passed_in_word=True,
    )
    client = _staff_client(school, MANAGER_WORK_PERMISSIONS, "manager-23a")

    response = _issue(client, school, enrollment)

    assert response.status_code == 201
    assert response.data["eligible"] is True
    assert response.data["snapshot"]["theoryExemptStateExam"] is True
    assert response.data["snapshot"]["theoryAttendancePercent"] == 0


def test_art23a_exemption_still_requires_the_internal_practical_exam():
    """The exemption covers the theory half only; art. 27's practical
    condition is untouched."""
    school = create_school("OSK Zwolnienie Bez Praktyki")
    enrollment = _enrollment(
        school,
        slug="zwolnienie-bez-praktyki",
        theory_done=0,
        theory_required=26,
        internal_theory=False,
        internal_practical=False,
        theory_passed_in_word=True,
    )
    client = _staff_client(school, MANAGER_WORK_PERMISSIONS, "manager-23a-praktyka")

    response = _issue(client, school, enrollment)

    assert response.status_code == 400
    refusal = TrainingCompletionCertificateRefusal.objects.get(enrollment=enrollment)
    assert refusal.missing_requirements == ["internal_exam_passed"]


def test_the_printable_document_states_what_the_certificate_has_to_say():
    """Slice 2/2: art. 27 recognises only the printed certificate."""
    school = create_school("OSK Zaswiadczenie Wydruk")
    client = _staff_client(school, MANAGER_WORK_PERMISSIONS, "wydruk-manager")
    enrollment = _enrollment(school, slug="wydruk")
    _issue(client, school, enrollment)

    response = client.get(DOCUMENT_URL.format(uuid=school.uuid, enrollment=enrollment.uuid))

    assert response.status_code == 200
    assert response.data["number"]
    assert response.data["school"]["name"] == "OSK Zaswiadczenie Wydruk"
    assert response.data["training"]["category"] == "B"
    assert response.data["legalBasis"].startswith("art. 27 ust. 4-5")
    # The product never claims the sheet matches an official template.
    assert "układ roboczy" in response.data["templateVersion"]


def test_there_is_no_document_before_the_manager_signs_one():
    """An unsigned lookalike would be a certificate to whoever receives it."""
    school = create_school("OSK Zaswiadczenie Niewydane")
    client = _staff_client(school, MANAGER_WORK_PERMISSIONS, "niewydane-manager")
    enrollment = _enrollment(school, slug="niewydane")

    response = client.get(DOCUMENT_URL.format(uuid=school.uuid, enrollment=enrollment.uuid))

    assert response.status_code == 404


def test_a_reprint_states_what_the_certificate_said_at_issue():
    """The same number and date must not print a later rename or edit."""
    school = create_school("OSK Zaswiadczenie Zamrozone")
    client = _staff_client(school, MANAGER_WORK_PERMISSIONS, "zamrozone-manager")
    enrollment = _enrollment(school, slug="zamrozone")
    student = enrollment.user
    student.birth_date = date(2005, 3, 1)
    student.save(update_fields=["birth_date"])
    _issue(client, school, enrollment)
    issuer_name = client.get(
        CERTIFICATE_URL.format(uuid=school.uuid, enrollment=enrollment.uuid)
    ).data["certificate"]["issuedByName"]

    student.last_name = "Nowak"
    student.birth_date = date(2004, 1, 1)
    student.save(update_fields=["last_name", "birth_date"])
    school.name = "OSK Po Zmianie"
    school.save(update_fields=["name"])
    enrollment.course_label = "Po zmianie"
    enrollment.save(update_fields=["course_label"])
    issuer = TrainingCompletionCertificate.objects.get(enrollment=enrollment).issued_by
    issuer.first_name = "Inny"
    issuer.save(update_fields=["first_name"])

    data = client.get(DOCUMENT_URL.format(uuid=school.uuid, enrollment=enrollment.uuid)).data

    assert data["student"] == {"fullName": "Lena K", "birthDate": "2005-03-01"}
    assert data["school"]["name"] == "OSK Zaswiadczenie Zamrozone"
    assert data["training"]["courseLabel"] == "Standardowy"
    assert data["issuedByName"] == issuer_name
    assert issuer_name != "Inny"


def test_a_certificate_issued_after_the_account_was_deleted_prints_the_real_identity():
    """The owner's call: the sheet keeps the person, as the register does."""
    school = create_school("OSK Zaswiadczenie Usuniete")
    client = _staff_client(school, MANAGER_WORK_PERMISSIONS, "usuniete-manager")
    enrollment = _enrollment(school, slug="usuniete")
    student = enrollment.user
    student.birth_date = date(2005, 3, 1)
    student.save(update_fields=["birth_date"])
    anonymize_user(student)

    assert _issue(client, school, enrollment).status_code == 201
    data = client.get(DOCUMENT_URL.format(uuid=school.uuid, enrollment=enrollment.uuid)).data

    assert data["student"] == {"fullName": "Lena K", "birthDate": "2005-03-01"}
