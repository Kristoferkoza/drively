from datetime import date, timedelta

import pytest
from django.db import connection
from django.test.utils import CaptureQueriesContext
from django.utils import timezone

from apps.schools.models import (
    CourseChatMessage,
    CourseChatReadState,
    CourseClosureReason,
    CourseExam,
    CourseExamKind,
    CourseExamStatus,
    CourseExamType,
    CourseInstructorAssignmentHistory,
    CoursePayment,
    CourseRequirementStatus,
    InstructorAssignmentProposal,
    SchoolCourseOffer,
    TheoryAttendance,
    TheoryAttendanceStatus,
    TheorySession,
    TrainingCompletionCertificate,
)
from apps.schools.permissions import INSTRUCTOR_WORK_PERMISSIONS
from apps.schools.services.course_closure import close_course_enrollment
from apps.users.models import UserNotification, UserNotificationType
from tests.helpers.api import authenticated_client
from tests.helpers.schools import (
    create_driving_lesson,
    create_enrollment,
    create_membership,
    create_school,
    create_user,
    get_category,
    give_public_reviews,
)

pytestmark = pytest.mark.django_db


def test_user_connections_include_courses_and_staff_affiliations():
    user = create_user()
    school = create_school()
    next_lesson_at = timezone.now() + timedelta(days=1)
    create_membership(
        user,
        school,
        INSTRUCTOR_WORK_PERMISSIONS,
        categories=["B"],
        next_lesson_at=next_lesson_at,
    )
    create_enrollment(
        user=user,
        school=school,
        category="B",
        course_label="Standardowy",
        status="ACTIVE",
        instructor_name="Adam Nowak",
        instructor_phone="+48 987 654 321",
        started_at=date(2026, 1, 10),
        last_lesson_at=timezone.now() - timedelta(days=1),
        next_lesson_at=next_lesson_at,
        theory_done=10,
        # Cat. B's 30h theory total is 26h of lectures + 4h of
        # first aid (§ 9 ust. 1 pkt 1), not 30h plus a separate 6h block.
        theory_required=26,
        first_aid_done=2,
        first_aid_required=4,
        practice_done=5,
        practice_required=30,
    )
    client = authenticated_client(user)

    response = client.get("/api/v1/schools/connections/")

    assert response.status_code == 200
    assert len(response.data["studentCourses"]) == 1
    assert response.data["studentCourses"][0]["school"]["name"] == "OSK AutoStart"
    assert response.data["studentCourses"][0]["progress"]["practice"] == {
        "done": 5,
        "required": 30,
        "used": 5,
        "reserved": 0,
    }
    assert len(response.data["instructorAffiliations"]) == 1
    assert response.data["instructorAffiliations"][0]["name"] == "OSK AutoStart"
    assert "Prowadzenie zajęć" in response.data["instructorAffiliations"][0]["permissions"]


def test_connections_count_the_unread_chat_of_every_course_in_one_query():
    student = create_user()
    staff = create_user(email="biuro@example.com")
    courses = {
        name: create_enrollment(
            user=student, school=create_school(name), started_at=date(2026, 1, 10)
        )
        for name in ("OSK Jeden", "OSK Dwa", "OSK Trzy")
    }
    CourseChatMessage.objects.create(
        enrollment=courses["OSK Jeden"], sender=staff, body="Dzień dobry"
    )
    CourseChatMessage.objects.create(enrollment=courses["OSK Jeden"], sender=student, body="Witam")
    CourseChatMessage.objects.create(
        enrollment=courses["OSK Dwa"], sender=staff, body="Termin jazdy"
    )
    for body in ("Pierwsza", "Druga"):
        CourseChatMessage.objects.create(enrollment=courses["OSK Trzy"], sender=staff, body=body)
    CourseChatMessage.objects.create(enrollment=courses["OSK Trzy"], sender=None, body="Usunięte")
    CourseChatReadState.objects.create(
        enrollment=courses["OSK Dwa"], user=student, last_read_at=timezone.now()
    )
    # The school reading its side of a thread leaves the learner's count alone.
    CourseChatReadState.objects.create(
        enrollment=courses["OSK Trzy"], user=staff, last_read_at=timezone.now()
    )
    client = authenticated_client(student)

    with CaptureQueriesContext(connection) as captured:
        response = client.get("/api/v1/schools/connections/")

    assert response.status_code == 200
    assert {
        course["school"]["name"]: course["chatUnreadCount"]
        for course in response.data["studentCourses"]
    } == {"OSK Jeden": 1, "OSK Dwa": 0, "OSK Trzy": 3}
    assert sum("coursechatmessage" in query["sql"] for query in captured.captured_queries) == 1


def _enroll_with_attendance(student, offset, count):
    """Courses at schools of their own, each with one register-tracked class attended."""
    starts_at = timezone.now()
    for index in range(offset, offset + count):
        school = create_school(f"OSK Postęp {index}")
        enrollment = create_enrollment(
            user=student, school=school, category="B", started_at=date(2026, 1, 10)
        )
        session = TheorySession.objects.create(
            school=school,
            topic="Znaki drogowe",
            location="Sala 1",
            starts_at=starts_at,
            ends_at=starts_at + timedelta(hours=2),
        )
        TheoryAttendance.objects.create(
            session=session, enrollment=enrollment, status=TheoryAttendanceStatus.PRESENT
        )


def test_connections_do_not_query_per_course():
    """Every course's progress comes with the list, not from queries of its own."""
    student = create_user()
    client = authenticated_client(student)
    _enroll_with_attendance(student, 0, 3)

    with CaptureQueriesContext(connection) as small:
        first = client.get("/api/v1/schools/connections/")
    _enroll_with_attendance(student, 3, 3)
    with CaptureQueriesContext(connection) as doubled:
        second = client.get("/api/v1/schools/connections/")

    assert first.status_code == second.status_code == 200
    assert [course["progress"]["theory"]["done"] for course in second.data["studentCourses"]] == [
        2
    ] * 6
    assert len(doubled.captured_queries) <= len(small.captured_queries), (
        f"{len(small.captured_queries)} queries over 3 courses, "
        f"{len(doubled.captured_queries)} over 6"
    )


def test_my_courses_include_payment_status_and_next_lesson():
    user = create_user("my-courses@example.com")
    school = create_school("OSK Moje Kursy")
    school.website = "https://osk-moje-kursy.example.com"
    school.save(update_fields=["website"])
    category = get_category("B")
    enrollment = create_enrollment(
        user=user,
        school=school,
        category="B",
        course_label="Standardowy",
        status="ACTIVE",
        instructor_name="Adam Nowak",
        instructor_phone="+48 987 654 321",
        started_at=date(2026, 1, 10),
        theory_done=12,
        theory_required=30,
        practice_done=4,
        practice_required=30,
    )
    CoursePayment.objects.create(
        user=user,
        enrollment=enrollment,
        amount=320000,
        provider_reference="DEMO-MY-COURSES",
        status="SUCCEEDED",
        paid_at=timezone.now(),
    )
    lesson = create_driving_lesson(
        enrollment=enrollment,
        school=school,
        category=category,
        starts_at=timezone.now() + timedelta(days=2),
        ends_at=timezone.now() + timedelta(days=2, minutes=90),
    )

    client = authenticated_client(user)

    response = client.get("/api/v1/schools/my-courses/")

    assert response.status_code == 200
    assert len(response.data) == 1
    item = response.data[0]
    assert item["uuid"] == str(enrollment.uuid)
    assert item["school"] == {
        "uuid": str(school.uuid),
        "name": "OSK Moje Kursy",
        "city": "Kraków",
        "phone": "+48 12 345 67 89",
        "email": "kontakt@example.com",
        "website": "https://osk-moje-kursy.example.com",
    }
    assert item["payment"]["status"] == "SUCCEEDED"
    assert item["nextLesson"]["uuid"] == str(lesson.uuid)
    assert item["nextLesson"]["schoolName"] == "OSK Moje Kursy"


def test_my_courses_have_blank_closure_fields_while_active():
    user = create_user("open-course-closure@example.com")
    school = create_school()
    create_enrollment(
        user=user,
        school=school,
        category="B",
        status="ACTIVE",
        started_at=date(2026, 1, 10),
    )

    client = authenticated_client(user)

    response = client.get("/api/v1/schools/my-courses/")

    assert response.status_code == 200
    item = response.data[0]
    assert item["closedAt"] is None
    assert item["closureReason"] == ""
    assert item["closureReasonLabel"] == ""
    assert item["closureNote"] == ""
    assert item["completionCertificateIssuedAt"] is None


def test_my_courses_expose_the_closure_reason_the_school_recorded():
    """A course the school interrupted must not read as completed: list and detail carry the
    closure reason label and date the school panel shows.
    """
    student = create_user("closed-course-student@example.com")
    manager = create_user("closed-course-manager@example.com")
    school = create_school("OSK Zamknięte Kursy")
    completed = create_enrollment(
        user=student,
        school=school,
        category="B",
        status="ACTIVE",
        started_at=date(2026, 1, 5),
        theory_done=30,
        practice_done="30.00",
    )
    CourseRequirementStatus.objects.create(
        enrollment=completed,
        internal_theory_exam_passed=True,
        internal_practical_exam_passed=True,
    )
    interrupted = create_enrollment(
        user=student,
        school=school,
        category="A",
        status="ACTIVE",
        started_at=date(2026, 1, 5),
    )
    close_course_enrollment(completed, reason=CourseClosureReason.COMPLETED, closed_by=manager)
    close_course_enrollment(
        interrupted,
        reason=CourseClosureReason.INTERRUPTED,
        closed_by=manager,
        note="Kursant przestał przychodzić.",
    )

    client = authenticated_client(student)

    list_response = client.get("/api/v1/schools/my-courses/")
    assert list_response.status_code == 200
    by_uuid = {item["uuid"]: item for item in list_response.data}
    completed_item = by_uuid[str(completed.uuid)]
    interrupted_item = by_uuid[str(interrupted.uuid)]

    assert completed_item["closureReason"] == "COMPLETED"
    assert completed_item["closureReasonLabel"] == "Szkolenie ukończone"
    assert completed_item["closedAt"] is not None
    assert completed_item["closureNote"] == ""
    assert completed_item["completionCertificateIssuedAt"] is None

    assert interrupted_item["closureReason"] == "INTERRUPTED"
    assert interrupted_item["closureReasonLabel"] == "Szkolenie przerwane"
    assert interrupted_item["closedAt"] is not None
    assert interrupted_item["closureNote"] == "Kursant przestał przychodzić."

    # The whole point of the card: the two closures must not read the same.
    assert completed_item["closureReasonLabel"] != interrupted_item["closureReasonLabel"]

    detail_response = client.get(f"/api/v1/schools/my-courses/{interrupted.uuid}/")
    assert detail_response.status_code == 200
    assert detail_response.data["closureReasonLabel"] == "Szkolenie przerwane"
    assert detail_response.data["closureNote"] == "Kursant przestał przychodzić."


def test_my_courses_show_the_learner_when_the_certificate_was_issued_and_nothing_else():
    student = create_user("certificate-course-student@example.com")
    school = create_school("OSK Zaswiadczenie Kursanta")
    enrollment = create_enrollment(
        user=student,
        school=school,
        category="B",
        status="INACTIVE",
        started_at=date(2026, 1, 5),
    )
    issued_at = timezone.now() - timedelta(days=5)
    TrainingCompletionCertificate.objects.create(
        enrollment=enrollment, school=school, number="7/2026", issued_at=issued_at
    )
    client = authenticated_client(student)

    list_item = client.get("/api/v1/schools/my-courses/").data[0]
    detail = client.get(f"/api/v1/schools/my-courses/{enrollment.uuid}/").data

    assert list_item["completionCertificateIssuedAt"] == issued_at
    assert detail["completionCertificateIssuedAt"] == issued_at
    assert "7/2026" not in str(detail)


def test_my_course_detail_is_limited_to_current_user():
    owner = create_user("my-course-owner@example.com")
    other = create_user("my-course-other@example.com")
    school = create_school("OSK Szczegóły Kursu")
    enrollment = create_enrollment(
        user=owner,
        school=school,
        category="B",
        course_label="Standardowy",
        status="ACTIVE",
        started_at=date(2026, 1, 10),
    )

    client = authenticated_client(other)

    forbidden_response = client.get(f"/api/v1/schools/my-courses/{enrollment.uuid}/")

    assert forbidden_response.status_code == 404

    client = authenticated_client(owner)
    response = client.get(f"/api/v1/schools/my-courses/{enrollment.uuid}/")

    assert response.status_code == 200
    assert response.data["uuid"] == str(enrollment.uuid)


def test_my_course_detail_includes_instructor_assignment_proposals():
    user = create_user("my-course-proposal-student@example.com")
    manager = create_user("my-course-proposal-manager@example.com")
    proposed_user = create_user(
        "my-course-proposal-instructor@example.com",
        first_name="Ewa",
        last_name="Szybka",
    )
    school = create_school("OSK Propozycja Dla Kursanta")
    proposed_instructor = create_membership(
        proposed_user,
        school,
        INSTRUCTOR_WORK_PERMISSIONS,
        categories=["B"],
    )
    enrollment = create_enrollment(
        user=user,
        school=school,
        category="B",
        course_label="Standardowy",
        status="ACTIVE",
        started_at=date(2026, 1, 10),
    )
    proposal = InstructorAssignmentProposal.objects.create(
        enrollment=enrollment,
        school=school,
        proposed_instructor=proposed_instructor,
        created_by=manager,
        reason="LONG_WAIT",
        message="Ewa ma wolne terminy już w tym tygodniu.",
        expires_at=timezone.now() + timedelta(days=3),
    )

    client = authenticated_client(user)

    response = client.get(f"/api/v1/schools/my-courses/{enrollment.uuid}/")

    assert response.status_code == 200
    [proposal_payload] = response.data["instructorAssignmentProposals"]
    assert proposal_payload["uuid"] == str(proposal.uuid)
    assert proposal_payload["status"] == "PENDING"
    assert proposal_payload["isActive"] is True
    assert proposal_payload["reasonLabel"] == "Krótszy czas oczekiwania"
    assert proposal_payload["proposedInstructorName"] == "Ewa Szybka"
    assert proposal_payload["message"] == "Ewa ma wolne terminy już w tym tygodniu."


def test_my_course_detail_expires_stale_instructor_assignment_proposal():
    user = create_user("my-course-proposal-expired-student@example.com")
    manager = create_user("my-course-proposal-expired-manager@example.com")
    proposed_user = create_user(
        "my-course-proposal-expired-instructor@example.com",
        first_name="Ewa",
        last_name="Wygasla",
    )
    school = create_school("OSK Wygasla Propozycja Kursanta")
    proposed_instructor = create_membership(
        proposed_user,
        school,
        INSTRUCTOR_WORK_PERMISSIONS,
        categories=["B"],
    )
    enrollment = create_enrollment(
        user=user,
        school=school,
        category="B",
        course_label="Standardowy",
        status="ACTIVE",
        started_at=date(2026, 1, 10),
    )
    proposal = InstructorAssignmentProposal.objects.create(
        enrollment=enrollment,
        school=school,
        proposed_instructor=proposed_instructor,
        created_by=manager,
        reason="LONG_WAIT",
        message="Ta propozycja powinna wygasnąć.",
        expires_at=timezone.now() - timedelta(hours=1),
    )

    client = authenticated_client(user)

    response = client.get(f"/api/v1/schools/my-courses/{enrollment.uuid}/")

    assert response.status_code == 200
    proposal.refresh_from_db()
    assert proposal.status == "EXPIRED"
    [proposal_payload] = response.data["instructorAssignmentProposals"]
    assert proposal_payload["status"] == "EXPIRED"
    assert proposal_payload["isActive"] is False
    assert proposal_payload["responseNote"] == (
        "Propozycja wygasła automatycznie po upływie terminu."
    )
    assert CourseInstructorAssignmentHistory.objects.filter(
        enrollment=enrollment,
        action="PROPOSAL_EXPIRED",
        assigned_instructor=proposed_instructor,
    ).exists()


def test_student_can_accept_instructor_assignment_proposal():
    user = create_user("my-course-proposal-accept-student@example.com")
    manager = create_user("my-course-proposal-accept-manager@example.com")
    proposed_user = create_user(
        "my-course-proposal-accept-instructor@example.com",
        first_name="Adam",
        last_name="Dostępny",
        phone="+48 600 700 800",
    )
    school = create_school("OSK Akceptacja Instruktora")
    proposed_instructor = create_membership(
        proposed_user,
        school,
        INSTRUCTOR_WORK_PERMISSIONS,
        categories=["B"],
    )
    enrollment = create_enrollment(
        user=user,
        school=school,
        category="B",
        course_label="Standardowy",
        status="ACTIVE",
        started_at=date(2026, 1, 10),
    )
    proposal = InstructorAssignmentProposal.objects.create(
        enrollment=enrollment,
        school=school,
        proposed_instructor=proposed_instructor,
        created_by=manager,
        reason="NO_AVAILABILITY",
        message="Adam może szybciej rozpocząć jazdy.",
        expires_at=timezone.now() + timedelta(days=3),
    )

    client = authenticated_client(user)

    response = client.patch(
        (
            f"/api/v1/schools/my-courses/{enrollment.uuid}/instructor-proposals/"
            f"{proposal.uuid}/response/"
        ),
        {"accepted": True, "responseNote": "Pasuje mi szybszy start jazd."},
        format="json",
    )

    assert response.status_code == 200
    proposal.refresh_from_db()
    enrollment.refresh_from_db()
    assert proposal.status == "ACCEPTED"
    assert proposal.response_note == "Pasuje mi szybszy start jazd."
    assert proposal.responded_at is not None
    assert enrollment.assigned_instructor == proposed_instructor
    assert enrollment.instructor_name == "Adam Dostępny"
    assert enrollment.instructor_phone == "+48 600 700 800"
    assert response.data["instructor"]["assigned"] is True
    assert response.data["instructor"]["name"] == "Adam Dostępny"
    assert response.data["instructorAssignmentProposals"][0]["status"] == "ACCEPTED"
    history_actions = set(
        CourseInstructorAssignmentHistory.objects.filter(enrollment=enrollment).values_list(
            "action", flat=True
        )
    )
    assert {"PROPOSAL_ACCEPTED", "ASSIGNED"}.issubset(history_actions)
    assert UserNotification.objects.filter(
        user=manager,
        type=UserNotificationType.INSTRUCTOR_PROPOSAL_RESPONSE,
        title="Kursant zaakceptował propozycję instruktora",
        action_url=f"/szkoly/{school.slug}/kursanci/{enrollment.uuid}/instruktor",
    ).exists()
    assert UserNotification.objects.filter(
        user=proposed_user,
        type=UserNotificationType.NEW_STUDENT_ASSIGNED,
        title="Przypisano kursanta",
    ).exists()


def test_student_can_decline_instructor_assignment_proposal():
    user = create_user("my-course-proposal-decline-student@example.com")
    manager = create_user("my-course-proposal-decline-manager@example.com")
    proposed_user = create_user(
        "my-course-proposal-decline-instructor@example.com",
        first_name="Ewa",
        last_name="Alternatywna",
    )
    school = create_school("OSK Odrzucenie Instruktora")
    proposed_instructor = create_membership(
        proposed_user,
        school,
        INSTRUCTOR_WORK_PERMISSIONS,
        categories=["B"],
    )
    enrollment = create_enrollment(
        user=user,
        school=school,
        category="B",
        course_label="Standardowy",
        status="ACTIVE",
        started_at=date(2026, 1, 10),
    )
    proposal = InstructorAssignmentProposal.objects.create(
        enrollment=enrollment,
        school=school,
        proposed_instructor=proposed_instructor,
        created_by=manager,
        reason="ORGANIZATION_CHANGE",
        message="Propozycja innego instruktora.",
        expires_at=timezone.now() + timedelta(days=3),
    )

    client = authenticated_client(user)

    response = client.patch(
        (
            f"/api/v1/schools/my-courses/{enrollment.uuid}/instructor-proposals/"
            f"{proposal.uuid}/response/"
        ),
        {"accepted": False, "responseNote": "Wolę poczekać."},
        format="json",
    )

    assert response.status_code == 200
    proposal.refresh_from_db()
    enrollment.refresh_from_db()
    assert proposal.status == "DECLINED"
    assert proposal.response_note == "Wolę poczekać."
    assert proposal.responded_at is not None
    assert enrollment.assigned_instructor is None
    assert response.data["instructorAssignmentProposals"][0]["status"] == "DECLINED"
    assert CourseInstructorAssignmentHistory.objects.filter(
        enrollment=enrollment,
        action="PROPOSAL_DECLINED",
        assigned_instructor=proposed_instructor,
    ).exists()
    assert UserNotification.objects.filter(
        user=manager,
        type=UserNotificationType.INSTRUCTOR_PROPOSAL_RESPONSE,
        title="Kursant odrzucił propozycję instruktora",
        action_url=f"/szkoly/{school.slug}/kursanci/{enrollment.uuid}/instruktor",
    ).exists()


def test_school_membership_detail_includes_public_profile_data():
    user = create_user("membership-profile@example.com")
    school = create_school("OSK Profil")
    school.description = "Szkoła jazdy z pełnym profilem publicznym."
    school.website = "https://osk-profil.example.com"
    school.image_url = "https://example.com/school.jpg"
    school.opening_hours = "Pon-Pt 8:00-18:00"
    school.latitude = 50.06465
    school.longitude = 19.94498
    school.pass_rate = 82
    school.registry_number = "OSK/12345"
    school.registry_authority = "Prezydent Miasta Krakowa"
    school.registry_verified_at = timezone.now()
    school.is_registry_verified = True
    school.save()
    school.refresh_from_db()
    # Eighteen fives and six fours average to exactly 4.75 over 24 reviews.
    # The rating is counted from reviews, so the numbers below have to be
    # earned rather than written into a column the model no longer has.
    give_public_reviews(school, *([5] * 18 + [4] * 6))
    category = get_category("B")
    SchoolCourseOffer.objects.create(school=school, category=category)
    for index, status in enumerate(
        [CourseExamStatus.PASSED] * 9 + [CourseExamStatus.FAILED] * 2,
        start=1,
    ):
        exam_student = create_user(f"membership-profile-result-{index}@example.com")
        enrollment = create_enrollment(
            user=exam_student,
            school=school,
            category="B",
            course_label="Standardowy",
            status="INACTIVE",
            started_at=date(2026, 1, 10),
        )
        CourseExam.objects.create(
            enrollment=enrollment,
            school=school,
            kind=CourseExamKind.STATE,
            type=CourseExamType.PRACTICAL,
            status=status,
            practice_passed=status == CourseExamStatus.PASSED,
        )
    create_membership(user, school, INSTRUCTOR_WORK_PERMISSIONS)
    client = authenticated_client(user)

    response = client.get(f"/api/v1/schools/memberships/{school.uuid}/")

    assert response.status_code == 200
    assert response.data["schoolName"] == "OSK Profil"
    assert response.data["description"] == "Szkoła jazdy z pełnym profilem publicznym."
    assert response.data["website"] == "https://osk-profil.example.com"
    assert response.data["imageUrl"] == "https://example.com/school.jpg"
    assert response.data["openingHours"] == "Pon-Pt 8:00-18:00"
    assert response.data["rating"] == 4.75
    assert response.data["reviewCount"] == 24
    assert response.data["passRate"] == 82
    assert response.data["categories"] == ["B"]
    assert response.data["location"] == {
        "latitude": 50.06465,
        "longitude": 19.94498,
        "googleMapsUrl": school.google_maps_url,
    }
    assert response.data["registryNumber"] == "OSK/12345"
    assert response.data["registryAuthority"] == "Prezydent Miasta Krakowa"
    assert response.data["registryVerifiedAt"] is not None
    assert response.data["isRegistryVerified"] is True


def test_school_membership_detail_is_limited_to_current_user():
    owner = create_user("owner@example.com")
    other = create_user("other@example.com")
    school = create_school()
    create_membership(owner, school, INSTRUCTOR_WORK_PERMISSIONS)
    client = authenticated_client(other)

    response = client.get(f"/api/v1/schools/memberships/{school.uuid}/")

    assert response.status_code == 404
