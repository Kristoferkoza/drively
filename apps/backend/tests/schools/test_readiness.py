from datetime import date, timedelta
from decimal import Decimal

import pytest
from django.utils import timezone

from apps.schools.models import (
    CourseDocument,
    CourseDocumentStatus,
    CourseDocumentType,
    CourseEnrollment,
    CourseRequirementStatus,
    TheoryAttendance,
    TheoryAttendanceStatus,
    TheorySession,
)
from apps.schools.models.choices import SchoolStaffDataScope
from apps.schools.permissions import MANAGER_WORK_PERMISSIONS
from apps.schools.services.documents import ensure_school_course_documents
from tests.helpers.api import authenticated_client
from tests.helpers.schools import (
    create_membership,
    create_school,
    create_user,
)

pytestmark = pytest.mark.django_db


def test_my_course_readiness_marks_missing_documents_and_lessons():
    # Age is computed against the real current day (readiness -> build_eligibility
    # uses timezone.localdate()), so the birth date must be relative to keep the
    # candidate always <18 and guardianConsentRequired stably True. The previously
    # hardcoded date 2008-07-01 stopped being <18 as time passed (time-bomb).
    today = timezone.localdate()
    minor_birth_date = date(today.year - 17, 1, 15)
    user = create_user("readiness-student@example.com", birth_date=minor_birth_date)
    school = create_school("OSK Readiness")
    enrollment = CourseEnrollment.objects.create(
        user=user,
        school=school,
        category="B",
        course_label="Standardowy",
        status="ACTIVE",
        started_at=date(2026, 1, 10),
        # QA-WEB-086: cat. B's 30h theory total is 26h of lectures + 4h of
        # first aid (§ 9 ust. 1 pkt 1), not 30h plus a separate 6h block.
        theory_done=26,
        theory_required=26,
        first_aid_done=4,
        first_aid_required=4,
        practice_done=12,
        practice_required=30,
    )

    client = authenticated_client(user)

    response = client.get(f"/api/v1/schools/my-courses/{enrollment.uuid}/readiness/")

    assert response.status_code == 200
    assert response.data["status"] == "MISSING_DOCUMENTS"
    assert response.data["guardianConsentRequired"] is True
    assert response.data["theoryExamReady"] is False
    assert response.data["practicalExamReady"] is False
    assert response.data["manual"]["internalExamRequired"] is True
    assert {item["key"]: item["status"] for item in response.data["items"]}["practice"] == "MISSING"


def test_guardian_consent_stays_required_after_the_student_turns_18_mid_course():
    """QA-WEB-032: the obligation is fixed at the day training started. A
    student who was a minor then, and whose guardian consent was never
    collected, must not read as "not required" just because today happens to
    be later than their 18th birthday: that erased the unmet requirement
    instead of recording that it once applied."""
    birth_date = date(2000, 1, 1)
    user = create_user("readiness-turned-18@example.com", birth_date=birth_date)
    school = create_school("OSK Pelnoletniosc")
    enrollment = CourseEnrollment.objects.create(
        user=user,
        school=school,
        category="B",
        course_label="Standardowy",
        status="ACTIVE",
        # Age 16 on this date: 2016 - 2000, and (June 1) is not before
        # (January 1), so no extra year gets subtracted. Adult long since,
        # by the time this test runs.
        started_at=date(2016, 6, 1),
    )

    client = authenticated_client(user)

    response = client.get(f"/api/v1/schools/my-courses/{enrollment.uuid}/readiness/")

    assert response.status_code == 200
    assert response.data["guardianConsentRequired"] is True
    guardian_item = next(
        item for item in response.data["items"] if item["key"] == "guardian_consent"
    )
    assert guardian_item["required"] is True
    assert guardian_item["status"] == "MISSING"


def test_guardian_consent_required_survives_a_started_at_dated_in_the_future():
    """QA-WEB-032 hardening: a roster import can record a course start dated
    ahead of today. Reading age at that future date would age the student
    past 18 sooner than they actually are, and a currently-minor student's
    unmet consent requirement must not be dodged this way."""
    today = timezone.localdate()
    minor_birth_date = date(today.year - 17, 1, 15)
    user = create_user("readiness-future-start@example.com", birth_date=minor_birth_date)
    school = create_school("OSK Import Przyszly")
    enrollment = CourseEnrollment.objects.create(
        user=user,
        school=school,
        category="B",
        course_label="Standardowy",
        status="ACTIVE",
        # Far enough ahead to clear the student's next birthday no matter
        # where in the year "today" falls.
        started_at=today + timedelta(days=400),
    )

    client = authenticated_client(user)

    response = client.get(f"/api/v1/schools/my-courses/{enrollment.uuid}/readiness/")

    assert response.status_code == 200
    assert response.data["guardianConsentRequired"] is True


def test_a_full_attendance_register_completes_theory_even_when_the_dead_counter_is_zero():
    """QA-DATA-002: theory_done stopped being written when L26-TEO-01 shipped
    the attendance register, so a student present at every class must not
    read as MISSING on their own readiness checklist."""
    user = create_user("readiness-register@example.com", birth_date=date(1998, 1, 1))
    school = create_school("OSK Frekwencja")
    enrollment = CourseEnrollment.objects.create(
        user=user,
        school=school,
        category="B",
        course_label="Standardowy",
        status="ACTIVE",
        started_at=date(2026, 1, 10),
        theory_done=0,
        theory_required=2,
        first_aid_done=4,
        first_aid_required=4,
        practice_done=30,
        practice_required=30,
    )
    starts_at = timezone.now()
    session = TheorySession.objects.create(
        school=school,
        topic="Znaki drogowe",
        location="Sala 1",
        starts_at=starts_at,
        ends_at=starts_at + timedelta(hours=2),
    )
    TheoryAttendance.objects.create(
        session=session,
        enrollment=enrollment,
        status=TheoryAttendanceStatus.PRESENT,
    )

    client = authenticated_client(user)

    response = client.get(f"/api/v1/schools/my-courses/{enrollment.uuid}/readiness/")

    assert response.status_code == 200
    items_by_key = {item["key"]: item["status"] for item in response.data["items"]}
    assert items_by_key["theory"] == "COMPLETED"


def test_the_hours_read_as_polish_not_as_a_decimal_dump():
    """An English decimal point had been sitting in Polish copy: 12.00 z 30.00."""
    user = create_user("readiness-hours@example.com", birth_date=date(1998, 1, 1))
    school = create_school("OSK Godziny")
    enrollment = CourseEnrollment.objects.create(
        user=user,
        school=school,
        category="B",
        course_label="Standardowy",
        status="ACTIVE",
        started_at=date(2026, 1, 10),
        practice_done=Decimal("12.50"),
        practice_required=30,
    )

    response = authenticated_client(user).get(
        f"/api/v1/schools/my-courses/{enrollment.uuid}/readiness/"
    )

    practice = next(item for item in response.data["items"] if item["key"] == "practice")
    assert practice["description"] == "Zrealizowano 12,5 z 30 wymaganych godzin."


def test_staff_can_update_course_readiness_and_documents():
    manager = create_user("readiness-manager@example.com")
    student = create_user("readiness-managed-student@example.com", birth_date=date(1998, 1, 1))
    school = create_school("OSK Readiness Staff")
    create_membership(manager, school, MANAGER_WORK_PERMISSIONS)
    enrollment = CourseEnrollment.objects.create(
        user=student,
        school=school,
        category="B",
        course_label="Standardowy",
        status="ACTIVE",
        started_at=date(2026, 1, 10),
        # QA-WEB-086: cat. B's 30h theory total is 26h of lectures + 4h of
        # first aid (§ 9 ust. 1 pkt 1), not 30h plus a separate 6h block.
        theory_done=26,
        theory_required=26,
        first_aid_done=4,
        first_aid_required=4,
        practice_done=30,
        practice_required=30,
    )

    client = authenticated_client(manager)

    response = client.patch(
        f"/api/v1/schools/memberships/{school.uuid}/students/{enrollment.uuid}/readiness/",
        {
            "pkkNumber": "PKK-123456",
            "pkkCompleted": True,
            "medicalCertificateCompleted": True,
            "guardianConsentCompleted": False,
            "theoryCompleted": True,
            "firstAidCompleted": True,
            "internalTheoryExamPassed": True,
            "internalPracticalExamPassed": True,
            "notes": "Kursant gotowy do egzaminu praktycznego.",
        },
        format="json",
    )

    assert response.status_code == 200
    assert response.data["status"] == "READY_FOR_PRACTICAL_EXAM"
    assert response.data["practicalExamReady"] is True
    assert response.data["pkkNumber"] == "PKK-123456"
    requirement_status = CourseRequirementStatus.objects.get(enrollment=enrollment)
    assert requirement_status.updated_by == manager
    assert requirement_status.pkk_completed is True
    assert (
        CourseDocument.objects.get(
            enrollment=enrollment,
            type=CourseDocumentType.PKK,
        ).status
        == CourseDocumentStatus.ACCEPTED
    )


def test_my_course_readiness_hides_the_staff_only_checklist_note():
    """QA-WEB-029: the checklist note's own placeholder promises staff-only
    visibility ("dla pracowników szkoły"), so the student's own readiness
    view must not leak it, even though the school's view legitimately shows
    the same note back to staff."""
    manager = create_user("readiness-note-manager@example.com")
    student = create_user("readiness-note-student@example.com", birth_date=date(1998, 1, 1))
    school = create_school("OSK Readiness Note")
    create_membership(manager, school, MANAGER_WORK_PERMISSIONS)
    enrollment = CourseEnrollment.objects.create(
        user=student,
        school=school,
        category="B",
        course_label="Standardowy",
        status="ACTIVE",
        started_at=date(2026, 1, 10),
    )
    manager_client = authenticated_client(manager)
    manager_client.patch(
        f"/api/v1/schools/memberships/{school.uuid}/students/{enrollment.uuid}/readiness/",
        {"notes": "Uwaga wewnetrzna: dopytac kierownika o PESEL."},
        format="json",
    )

    student_response = authenticated_client(student).get(
        f"/api/v1/schools/my-courses/{enrollment.uuid}/readiness/"
    )
    staff_response = manager_client.get(
        f"/api/v1/schools/memberships/{school.uuid}/students/{enrollment.uuid}/readiness/"
    )

    assert student_response.status_code == 200
    assert student_response.data["notes"] == ""
    assert staff_response.status_code == 200
    assert staff_response.data["notes"] == "Uwaga wewnetrzna: dopytac kierownika o PESEL."


def test_art23a_exemption_makes_the_practical_exam_ready_without_an_internal_theory_exam():
    """L26-LEX-05: a passed state theory exam exempts the student from the
    internal exam's theory part, the checklist self-corrects without a staff
    toggle."""
    manager = create_user("readiness-23a-manager@example.com")
    student = create_user("readiness-23a-student@example.com", birth_date=date(1998, 1, 1))
    school = create_school("OSK Readiness 23a")
    create_membership(manager, school, MANAGER_WORK_PERMISSIONS)
    enrollment = CourseEnrollment.objects.create(
        user=student,
        school=school,
        category="B",
        course_label="Standardowy",
        status="ACTIVE",
        started_at=date(2026, 1, 10),
        theory_done=0,
        theory_required=26,
        first_aid_done=4,
        first_aid_required=4,
        practice_done=30,
        practice_required=30,
    )
    client = authenticated_client(manager)
    url = f"/api/v1/schools/memberships/{school.uuid}/students/{enrollment.uuid}/readiness/"

    client.patch(
        url,
        {
            "pkkCompleted": True,
            "medicalCertificateCompleted": True,
            "guardianConsentCompleted": False,
            "theoryCompleted": True,
            "firstAidCompleted": True,
            "internalTheoryExamPassed": False,
            "internalPracticalExamPassed": True,
        },
        format="json",
    )
    requirement_status = CourseRequirementStatus.objects.get(enrollment=enrollment)
    requirement_status.theory_passed_in_word = True
    requirement_status.save(update_fields=["theory_passed_in_word"])

    response = client.get(url)

    assert response.status_code == 200
    assert response.data["manual"]["internalTheoryExamPassed"] is False
    assert response.data["practicalExamReady"] is True


def test_staff_readiness_update_requires_student_management_permission():
    user = create_user("readiness-viewer@example.com")
    student = create_user("readiness-viewed-student@example.com")
    school = create_school("OSK Readiness No Manage")
    # School-wide on purpose: the subject here is the missing *permission* to
    # edit, so the reader has to be able to reach the enrollment at all.
    create_membership(
        user,
        school,
        {"canViewStudents": True},
        data_scope=SchoolStaffDataScope.SCHOOL,
    )
    enrollment = CourseEnrollment.objects.create(
        user=student,
        school=school,
        category="B",
        course_label="Standardowy",
        status="ACTIVE",
        started_at=date(2026, 1, 10),
    )

    client = authenticated_client(user)

    get_response = client.get(
        f"/api/v1/schools/memberships/{school.uuid}/students/{enrollment.uuid}/readiness/"
    )
    patch_response = client.patch(
        f"/api/v1/schools/memberships/{school.uuid}/students/{enrollment.uuid}/readiness/",
        {"pkkCompleted": True},
        format="json",
    )

    assert get_response.status_code == 200
    assert patch_response.status_code == 403


def _managed_enrollment(prefix: str):
    manager = create_user(f"{prefix}-manager@example.com")
    student = create_user(f"{prefix}-student@example.com", birth_date=date(1998, 1, 1))
    school = create_school(f"OSK {prefix}")
    create_membership(manager, school, MANAGER_WORK_PERMISSIONS)
    enrollment = CourseEnrollment.objects.create(
        user=student,
        school=school,
        category="B",
        course_label="Standardowy",
        status="ACTIVE",
        started_at=date(2026, 1, 10),
    )
    client = authenticated_client(manager)
    url = f"/api/v1/schools/memberships/{school.uuid}/students/{enrollment.uuid}/readiness/"
    return client, url, enrollment


def _profile(enrollment):
    """The candidate profile this course points at, or None if none was made.

    Where the profile physically is belongs to the profile (§ 8), so the dates
    the office ticks are read from there rather than from the course.
    """
    return CourseRequirementStatus.objects.get(enrollment=enrollment).candidate_profile


def _returned_at(enrollment):
    profile = _profile(enrollment)

    return profile.released_at if profile else None


def test_the_office_can_record_that_the_pkk_travelled():
    """L26-FRM-03: the completion package asked a question nothing could answer.

    The dates existed on the model and nothing
    wrote to them, so "Zwrot profilu PKK do starostwa" was a package item no
    school could ever tick. Both are recorded from the same form the office
    already uses.
    """

    client, url, enrollment = _managed_enrollment("pkk-travel")

    response = client.patch(url, {"pkkDownloaded": True, "pkkReturned": True}, format="json")

    assert response.status_code == 200
    profile = _profile(enrollment)
    assert profile.blocked_at is not None
    assert profile.released_at is not None
    assert response.data["manual"]["pkkReturnedAt"] is not None


def test_the_date_the_profile_came_back_is_not_rewritten():
    """Reopening the form must not backdate or postdate what already happened."""

    client, url, enrollment = _managed_enrollment("pkk-stable")
    client.patch(url, {"pkkReturned": True}, format="json")
    recorded = _returned_at(enrollment)

    client.patch(url, {"pkkReturned": True, "pkkCompleted": True}, format="json")

    assert _returned_at(enrollment) == recorded


def test_unticking_the_box_says_the_profile_is_not_back():
    """A mistake has to be correctable, or the office stops using the field."""

    client, url, enrollment = _managed_enrollment("pkk-undo")
    client.patch(url, {"pkkReturned": True}, format="json")

    client.patch(url, {"pkkReturned": False}, format="json")

    assert _returned_at(enrollment) is None


def test_a_form_that_says_nothing_about_the_profile_leaves_it_alone():
    """The form is patched field by field; silence is not "no"."""

    client, url, enrollment = _managed_enrollment("pkk-silent")
    client.patch(url, {"pkkReturned": True}, format="json")
    recorded = _returned_at(enrollment)

    client.patch(url, {"notes": "Nic o profilu."}, format="json")

    assert _returned_at(enrollment) == recorded


@pytest.mark.parametrize(
    "status",
    [
        CourseDocumentStatus.PENDING,
        CourseDocumentStatus.RECEIVED,
        CourseDocumentStatus.NEEDS_CORRECTION,
        CourseDocumentStatus.REJECTED,
    ],
)
def test_saving_the_checklist_does_not_collapse_a_document_under_review(status):
    """QA-WEB-027: an unchecked box means "the office made no decision here",
    not "the candidate's submission is gone". Only an explicit ACCEPTED ->
    unticked transition may fall back to MISSING."""

    client, url, enrollment = _managed_enrollment(f"doc-keep-{status.lower()}")
    reviewer = create_user(f"doc-keep-{status.lower()}-reviewer@example.com")
    reviewed_at = timezone.now() - timedelta(days=1)
    document = CourseDocument.objects.create(
        enrollment=enrollment,
        type=CourseDocumentType.MEDICAL_CERTIFICATE,
        status=status,
        verified_by=reviewer,
        verified_at=reviewed_at,
    )

    response = client.patch(
        url,
        {"medicalCertificateCompleted": False, "notes": "Kursant dosłał notatkę."},
        format="json",
    )

    assert response.status_code == 200
    document.refresh_from_db()
    assert document.status == status
    assert document.verified_by == reviewer
    assert document.verified_at == reviewed_at


def test_saving_the_checklist_still_lets_the_office_revoke_an_acceptance():
    """The one legitimate meaning of unticking: undoing a prior acceptance."""

    client, url, enrollment = _managed_enrollment("doc-revoke")
    document = CourseDocument.objects.create(
        enrollment=enrollment,
        type=CourseDocumentType.MEDICAL_CERTIFICATE,
        status=CourseDocumentStatus.ACCEPTED,
    )

    response = client.patch(url, {"medicalCertificateCompleted": False}, format="json")

    assert response.status_code == 200
    document.refresh_from_db()
    assert document.status == CourseDocumentStatus.MISSING
    assert document.verified_by is None
    assert document.verified_at is None


def test_saving_the_checklist_does_not_fabricate_a_document_the_course_never_required():
    """QA-WEB-028: the form always submits every checkbox key, including ones
    it never rendered a control for (an adult category B course has no
    guardian-consent or psychological-certificate checkbox in the DOM).
    Saving the checklist must not create rows for document types the
    enrollment does not actually require."""
    client, url, enrollment = _managed_enrollment("doc-scope-adult")

    response = client.patch(
        url,
        {
            "guardianConsentCompleted": False,
            "psychologicalCertificateCompleted": False,
            "notes": "Kursantka prosi o kontakt.",
        },
        format="json",
    )

    assert response.status_code == 200
    created_types = set(
        CourseDocument.objects.filter(enrollment=enrollment).values_list("type", flat=True)
    )
    assert CourseDocumentType.GUARDIAN_CONSENT not in created_types
    assert CourseDocumentType.PSYCHOLOGICAL_CERTIFICATE not in created_types


def test_saving_the_checklist_still_creates_documents_the_course_does_require():
    """The requiredness guard must not swallow the types the enrollment
    genuinely needs: PKK and the medical certificate apply to every course."""
    client, url, enrollment = _managed_enrollment("doc-scope-required")

    response = client.patch(
        url,
        {"pkkCompleted": True, "medicalCertificateCompleted": True},
        format="json",
    )

    assert response.status_code == 200
    created_types = set(
        CourseDocument.objects.filter(enrollment=enrollment).values_list("type", flat=True)
    )
    assert CourseDocumentType.PKK in created_types
    assert CourseDocumentType.MEDICAL_CERTIFICATE in created_types


def test_a_preexisting_document_stays_editable_once_its_requirement_drops():
    """A row that already exists represents something real even if the
    requirement that first created it no longer applies (e.g. a minor who
    turned 18 mid-course); only fabricating a brand-new row is the bug."""
    client, url, enrollment = _managed_enrollment("doc-scope-preexisting")
    document = CourseDocument.objects.create(
        enrollment=enrollment,
        type=CourseDocumentType.GUARDIAN_CONSENT,
        status=CourseDocumentStatus.MISSING,
    )

    response = client.patch(url, {"guardianConsentCompleted": True}, format="json")

    assert response.status_code == 200
    document.refresh_from_db()
    assert document.status == CourseDocumentStatus.ACCEPTED


def test_the_office_can_record_the_medical_certificate_expiry_date():
    """QA-WEB-031: mirrors `medical_exam_valid_until` on
    `SchoolStaffMembership` - the office records when the candidate's own
    medical certificate stops being valid, the same signal already kept for
    an instructor's exam and a vehicle's inspection."""
    client, url, enrollment = _managed_enrollment("medcert-record")
    valid_until = timezone.localdate() + timedelta(days=400)

    response = client.patch(
        url,
        {"medicalCertificateValidUntil": valid_until.isoformat()},
        format="json",
    )

    assert response.status_code == 200
    assert response.data["manual"]["medicalCertificateValidUntil"] == valid_until.isoformat()
    requirement_status = CourseRequirementStatus.objects.get(enrollment=enrollment)
    assert requirement_status.medical_certificate_valid_until == valid_until


def test_the_medical_certificate_expiry_date_stays_empty_until_recorded():
    """An empty field means "not tracked", never "expired" - same rule as the
    instructor and vehicle dates this mirrors."""
    client, url, _enrollment = _managed_enrollment("medcert-empty")

    response = client.get(url)

    assert response.status_code == 200
    assert response.data["manual"]["medicalCertificateValidUntil"] is None


def test_the_office_can_clear_a_recorded_medical_certificate_expiry_date():
    client, url, enrollment = _managed_enrollment("medcert-clear")
    client.patch(
        url,
        {"medicalCertificateValidUntil": (timezone.localdate() + timedelta(days=30)).isoformat()},
        format="json",
    )

    response = client.patch(url, {"medicalCertificateValidUntil": None}, format="json")

    assert response.status_code == 200
    assert response.data["manual"]["medicalCertificateValidUntil"] is None
    requirement_status = CourseRequirementStatus.objects.get(enrollment=enrollment)
    assert requirement_status.medical_certificate_valid_until is None


def test_a_student_reads_but_cannot_write_their_medical_certificate_expiry_date():
    """The student's own readiness endpoint has no PATCH method at all, so
    there is no route through which a learner could set this date - only
    read it back once the office has recorded it."""
    client, url, enrollment = _managed_enrollment("medcert-student-read")
    valid_until = timezone.localdate() + timedelta(days=200)
    client.patch(
        url,
        {"medicalCertificateValidUntil": valid_until.isoformat()},
        format="json",
    )

    student_response = authenticated_client(enrollment.user).get(
        f"/api/v1/schools/my-courses/{enrollment.uuid}/readiness/"
    )

    assert student_response.status_code == 200
    assert (
        student_response.data["manual"]["medicalCertificateValidUntil"] == valid_until.isoformat()
    )
    # The student's own readiness route only ever registered a GET (`courses.py`
    # -> `MyCourseReadinessView`), so there is no PATCH handler to reach at all,
    # regardless of what a request tries to send.
    patch_response = authenticated_client(enrollment.user).patch(
        f"/api/v1/schools/my-courses/{enrollment.uuid}/readiness/",
        {"medicalCertificateValidUntil": None},
        format="json",
    )
    assert patch_response.status_code == 405


def test_the_medical_certificate_document_row_carries_the_recorded_expiry_date():
    """QA-WEB-031: the date lives on `CourseRequirementStatus`, but the office
    and the candidate both see it on the medical certificate's own row in the
    documents list, not only inside the manual checklist block."""
    client, url, enrollment = _managed_enrollment("medcert-document-row")
    # The placeholders a real enrolment path leaves behind: the checklist reads
    # them now instead of creating them while rendering, and the PKK row this
    # asserts on is one nothing else in the test writes.
    ensure_school_course_documents(enrollment.school)
    valid_until = timezone.localdate() + timedelta(days=100)
    client.patch(
        url,
        {
            "medicalCertificateCompleted": True,
            "medicalCertificateValidUntil": valid_until.isoformat(),
        },
        format="json",
    )

    response = client.get(url)

    assert response.status_code == 200
    documents_by_type = {document["type"]: document for document in response.data["documents"]}
    # A SerializerMethodField carries the raw model value into `response.data`
    # (the JSON renderer, not this test client, is what turns a `date` into a
    # wire-format string), so the comparison is against the date itself.
    assert documents_by_type[CourseDocumentType.MEDICAL_CERTIFICATE]["validUntil"] == valid_until
    assert documents_by_type[CourseDocumentType.PKK]["validUntil"] is None
