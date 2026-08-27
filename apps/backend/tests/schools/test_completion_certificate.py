"""L26-DOC-07, the statutory gate on the certificate of completed training.

Art. 27 ust. 4-5 ustawy o kierujących pojazdami: the certificate may go only to
someone who attended at least 80% of the theory classes, completed the practical
training in full and passed the internal exam; the school manager signs it. The
acceptance criterion is a **refusal gate**, the system must not issue one when
the conditions are unmet, and the attempt must leave a trace.
"""

from datetime import date, timedelta
from decimal import Decimal

import pytest
from django.utils import timezone

from apps.schools.models import (
    CourseEnrollment,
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
from tests.helpers.api import authenticated_client
from tests.helpers.schools import (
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
    enrollment = CourseEnrollment.objects.create(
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
    create_membership(user, school, permissions, position=slug)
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
    """QA-DATA-007: package hours credited on top of the course plan must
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
    """QA-WEB-057: the register's own count of marked classes is not the
    denominator. Two classes recorded, both attended, is not "100%" against a
    thirty-hour course plan; the act's 80% is measured against
    ``theory_required``, the course's own planned theory hours."""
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
    """QA-SEC-003: the ``is_manager`` badge used to derive from any one of three
    unrelated permissions, so a colleague holding only ``canManageFinances``
    could sign the statutory certificate. It no longer can.

    ``canManageStudents`` is granted alongside it so the request reaches
    ``_may_issue`` at all, otherwise it would be refused earlier by the
    student-management capability gate the endpoint also enforces.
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
    """L26-LEX-05: a passed state theory exam exempts the student from the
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
