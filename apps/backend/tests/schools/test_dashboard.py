from datetime import date, datetime, time, timedelta

import pytest
from django.utils import timezone

from apps.common.day_bounds import get_local_day_bounds
from apps.schools.models import (
    Branch,
    CoursePayment,
    DrivingLessonStatus,
    InstructorAssignmentProposal,
    InstructorAssignmentProposalReason,
    InstructorAssignmentProposalStatus,
    SchoolAnnouncement,
    SchoolCourseOffer,
    SchoolReview,
    SchoolReviewStatus,
    SchoolStaffDataScope,
    SchoolStaffJoinRequest,
    SchoolVehicleStatus,
)
from apps.schools.permissions import (
    EMPTY_WORK_PERMISSIONS,
    INSTRUCTOR_WORK_PERMISSIONS,
    MANAGER_WORK_PERMISSIONS,
    OFFICE_WORK_PERMISSIONS,
    OWNER_WORK_PERMISSIONS,
)
from apps.theory.models import (
    AnswerKey,
    ExamSession,
    Question,
    TheoryPracticeAnswer,
)
from apps.users.models import UserNotification, UserNotificationPreferences
from tests.helpers.api import authenticated_client
from tests.helpers.schools import (
    create_driving_lesson,
    create_enrollment,
    create_membership,
    create_school,
    create_user,
    create_vehicle,
    create_weekly_availability,
    get_category,
)

pytestmark = pytest.mark.django_db


def test_dashboard_nav_state_reflects_user_school_and_course_data():
    user = create_user()
    school = create_school()
    membership = create_membership(user, school, INSTRUCTOR_WORK_PERMISSIONS, categories=["B"])
    create_enrollment(
        user=user,
        school=school,
        category="B",
        course_label="Standardowy",
        status="ACTIVE",
        started_at=date(2026, 1, 10),
    )
    UserNotificationPreferences.objects.create(
        user=user,
        show_learning_section=False,
    )
    UserNotification.objects.create(
        user=user,
        title="Nieprzeczytane powiadomienie",
        message="To powiadomienie powinno zwiększać licznik w nawigacji.",
    )
    UserNotification.objects.create(
        user=user,
        title="Przeczytane powiadomienie",
        message="To powiadomienie nie powinno zwiększać licznika.",
        read_at=timezone.now(),
    )
    client = authenticated_client(user)

    response = client.get("/api/v1/dashboard/nav/")

    assert response.status_code == 200
    assert response.data["hideLearningSection"] is True
    assert response.data["hasEnrollments"] is True
    assert response.data["unreadNotificationsCount"] == 1
    assert response.data["schools"] == [
        {
            "uuid": str(school.uuid),
            "slug": school.slug,
            "name": "OSK AutoStart",
            # The switcher labels each entry with this reach, and reads it from
            # here rather than fetching the whole membership list for one field.
            "dataScope": membership.data_scope,
        }
    ]


def test_school_dashboard_returns_card_data_for_manager():
    manager = create_user("dashboard-manager@example.com")
    student = create_user("dashboard-student@example.com")
    candidate = create_user("dashboard-candidate@example.com")
    school = create_school("OSK Dashboard")
    create_weekly_availability(school)
    category = get_category("B")
    category_a = get_category("A")
    membership = create_membership(
        manager,
        school,
        MANAGER_WORK_PERMISSIONS,
    )
    create_enrollment(
        user=student,
        school=school,
        category="B",
        course_label="Standardowy",
        status="ACTIVE",
        instructor_name="",
        started_at=timezone.localdate(),
        total_price=3200,
    )
    enrollment = create_enrollment(
        user=student,
        school=school,
        category="B",
        course_label="Standardowy",
        status="ACTIVE",
        instructor_name="Adam Nowak",
        started_at=date(2026, 1, 10),
        total_price=3200,
    )
    CoursePayment.objects.create(
        user=student,
        enrollment=enrollment,
        amount=3200,
        provider_reference="DEMO-DASHBOARD",
        status="SUCCEEDED",
        paid_at=timezone.now(),
    )
    create_driving_lesson(
        enrollment=enrollment,
        school=school,
        instructor=membership,
        category=category,
        starts_at=timezone.now() + timedelta(days=1),
        ends_at=timezone.now() + timedelta(days=1, minutes=90),
    )
    SchoolStaffJoinRequest.objects.create(user=candidate, school=school)
    SchoolReview.objects.create(
        school=school,
        author_name="Kursant",
        category=category,
        rating=5,
        date=timezone.localdate(),
        comment="Bardzo dobra szkoła jazdy.",
        status=SchoolReviewStatus.PUBLIC,
    )
    SchoolReview.objects.create(
        school=school,
        author_name="Kursant oczekujący",
        category=category,
        rating=1,
        date=timezone.localdate(),
        comment="Opinia czeka na weryfikację.",
        status=SchoolReviewStatus.PENDING,
    )
    SchoolReview.objects.create(
        school=school,
        author_name="Kursant ukryty",
        category=category,
        rating=2,
        date=timezone.localdate(),
        comment="Opinia ukryta w panelu szkoły.",
        status=SchoolReviewStatus.HIDDEN,
    )
    SchoolCourseOffer.objects.create(
        school=school,
        category=category,
        name="Kurs standardowy B",
        base_price=3200,
        accepts_enrollments=True,
    )
    SchoolCourseOffer.objects.create(
        school=school,
        category=category_a,
        name="Kurs ekspresowy A",
        base_price=2600,
        accepts_enrollments=False,
    )

    client = authenticated_client(manager)

    response = client.get(f"/api/v1/schools/memberships/{school.uuid}/dashboard/")

    assert response.status_code == 200
    assert len(response.data["upcomingLessons"]) == 1
    assert len(response.data["tomorrowLessons"]) == 1
    assert response.data["tomorrowLessons"][0]["studentName"]
    assert response.data["myTodayLessons"] == []
    assert response.data["myPendingLessons"] == []
    assert response.data["myStudents"] == []
    assert len(response.data["studentsWaitingForInstructor"]) == 1
    assert response.data["studentsWaitingForInstructor"][0]["fullName"]
    assert response.data["studentsWithoutFirstLesson"] == []
    assert response.data["pendingInstructorProposals"] == []
    assert response.data["students"] == {
        "activeStudents": 2,
        "newStudentsThisMonth": 1,
        "unassignedActiveStudents": 1,
    }
    assert response.data["staff"]["totalCount"] == 1
    assert response.data["staff"]["pendingCount"] == 1
    assert response.data["vehicles"] == {
        "allCount": 0,
        "availableCount": 0,
        "inServiceCount": 0,
        "retiredCount": 0,
        "documentsDueCount": 0,
    }
    assert response.data["reviews"]["averageRating"] == 5.0
    assert response.data["reviews"]["allCount"] == 3
    assert response.data["reviews"]["publicCount"] == 1
    assert response.data["reviews"]["pendingCount"] == 1
    assert response.data["reviews"]["hiddenCount"] == 1
    assert len(response.data["reviews"]["latestReviews"]) == 3
    assert response.data["reviews"]["latestReviews"][0]["status"] == SchoolReviewStatus.HIDDEN
    assert response.data["reviews"]["latestReviews"][0]["categoryName"] == category.name
    assert response.data["pricing"] == {
        "totalOffersCount": 2,
        "activeOffersCount": 2,
        "activeCategoriesCount": 2,
        "acceptingEnrollmentsCount": 1,
        "lowestPrice": 2600,
    }
    assert response.data["finances"][timezone.localdate().month - 1]["revenue"] == 3200
    assert response.data["announcements"] == {"items": []}
    assert response.data["schoolAvailability"]["MONDAY"]["enabled"] is True


def test_school_dashboard_returns_tomorrow_lessons_for_school_team():
    manager = create_user("tomorrow-dashboard-manager@example.com")
    student = create_user(
        "tomorrow-dashboard-student@example.com",
        first_name="Ola",
        last_name="Jutro",
    )
    school = create_school("OSK Jutro")
    category = get_category("B")
    membership = create_membership(
        manager,
        school,
        MANAGER_WORK_PERMISSIONS,
    )
    enrollment = create_enrollment(
        user=student,
        school=school,
        category="B",
        course_label="Standardowy",
        status="ACTIVE",
        instructor_name="Adam Instruktor",
        started_at=timezone.localdate(),
        total_price=3200,
    )
    tomorrow_at_9 = timezone.make_aware(
        datetime.combine(timezone.localdate() + timedelta(days=1), time(hour=9)),
    )
    today_at_9 = tomorrow_at_9 - timedelta(days=1)
    day_after_tomorrow_at_9 = tomorrow_at_9 + timedelta(days=1)

    create_driving_lesson(
        enrollment=enrollment,
        school=school,
        instructor=membership,
        category=category,
        starts_at=today_at_9,
        ends_at=today_at_9 + timedelta(minutes=90),
    )
    tomorrow_lesson = create_driving_lesson(
        enrollment=enrollment,
        school=school,
        instructor=membership,
        category=category,
        starts_at=tomorrow_at_9,
        ends_at=tomorrow_at_9 + timedelta(minutes=90),
    )
    create_driving_lesson(
        enrollment=enrollment,
        school=school,
        instructor=membership,
        category=category,
        status=DrivingLessonStatus.CANCELLED,
        starts_at=tomorrow_at_9 + timedelta(hours=2),
        ends_at=tomorrow_at_9 + timedelta(hours=3, minutes=30),
    )
    create_driving_lesson(
        enrollment=enrollment,
        school=school,
        instructor=membership,
        category=category,
        starts_at=day_after_tomorrow_at_9,
        ends_at=day_after_tomorrow_at_9 + timedelta(minutes=90),
    )

    client = authenticated_client(manager)

    response = client.get(f"/api/v1/schools/memberships/{school.uuid}/dashboard/")

    assert response.status_code == 200
    assert [item["uuid"] for item in response.data["tomorrowLessons"]] == [
        str(tomorrow_lesson.uuid),
    ]
    assert response.data["tomorrowLessons"][0]["studentName"] == "Ola Jutro"
    assert response.data["tomorrowLessons"][0]["startTime"] == "09:00:00"


def test_school_dashboard_scopes_lessons_to_the_instructor_own_schedule():
    """A plain instructor sees their own lessons: canViewLessons in the instructor preset
    does not hand over a colleague's lessons or the student contacts on them.
    """
    instructor = create_user(
        "scope-instructor@example.com",
        first_name="Ja",
        last_name="Sam",
    )
    colleague = create_user("scope-colleague@example.com")
    own_student = create_user(
        "scope-own-student@example.com",
        first_name="Wlasny",
        last_name="Kursant",
    )
    colleague_student = create_user(
        "scope-colleague-student@example.com",
        first_name="Kolega",
        last_name="Kursant",
        phone="+48 501 999 888",
    )
    school = create_school("OSK Zakres")
    category = get_category("B")
    membership = create_membership(
        instructor,
        school,
        INSTRUCTOR_WORK_PERMISSIONS,
        categories=["B"],
    )
    colleague_membership = create_membership(
        colleague,
        school,
        INSTRUCTOR_WORK_PERMISSIONS,
        categories=["B"],
    )
    own_enrollment = create_enrollment(
        user=own_student,
        school=school,
        category="B",
        course_label="Standardowy",
        status="ACTIVE",
        assigned_instructor=membership,
        assigned_instructor_at=timezone.now() - timedelta(days=1),
        started_at=timezone.localdate(),
    )
    colleague_enrollment = create_enrollment(
        user=colleague_student,
        school=school,
        category="B",
        course_label="Standardowy",
        status="ACTIVE",
        assigned_instructor=colleague_membership,
        assigned_instructor_at=timezone.now() - timedelta(days=1),
        started_at=timezone.localdate(),
    )
    tomorrow_at_9 = timezone.make_aware(
        datetime.combine(timezone.localdate() + timedelta(days=1), time(hour=9)),
    )
    # Anchored to a named day rather than to "an hour from now", which lands on
    # tomorrow whenever the suite runs late in the evening and puts a second
    # lesson into the window the last assertion is about.
    day_after_at_9 = timezone.make_aware(
        datetime.combine(timezone.localdate() + timedelta(days=2), time(hour=9)),
    )
    own_upcoming = create_driving_lesson(
        enrollment=own_enrollment,
        school=school,
        instructor=membership,
        category=category,
        starts_at=day_after_at_9,
        ends_at=day_after_at_9 + timedelta(minutes=90),
    )
    own_tomorrow = create_driving_lesson(
        enrollment=own_enrollment,
        school=school,
        instructor=membership,
        category=category,
        starts_at=tomorrow_at_9,
        ends_at=tomorrow_at_9 + timedelta(minutes=90),
    )
    create_driving_lesson(
        enrollment=colleague_enrollment,
        school=school,
        instructor=colleague_membership,
        category=category,
        starts_at=day_after_at_9,
        ends_at=day_after_at_9 + timedelta(minutes=90),
    )
    create_driving_lesson(
        enrollment=colleague_enrollment,
        school=school,
        instructor=colleague_membership,
        category=category,
        starts_at=tomorrow_at_9,
        ends_at=tomorrow_at_9 + timedelta(minutes=90),
    )

    client = authenticated_client(instructor)

    response = client.get(f"/api/v1/schools/memberships/{school.uuid}/dashboard/")

    assert response.status_code == 200
    # upcomingLessons has no date ceiling, so both of the instructor's own
    # lessons qualify; what matters here is that neither of the colleague's
    # lessons is among them.
    assert {item["uuid"] for item in response.data["upcomingLessons"]} == {
        str(own_upcoming.uuid),
        str(own_tomorrow.uuid),
    }
    assert [item["uuid"] for item in response.data["tomorrowLessons"]] == [
        str(own_tomorrow.uuid),
    ]
    assert all(item["studentName"] == "Wlasny Kursant" for item in response.data["upcomingLessons"])


def test_school_dashboard_schedule_follows_the_stored_scope():
    """The dashboard narrows like every other surface,
    and the scope is what widens it back.
    """
    viewer = create_user("scope-viewer@example.com")
    student = create_user(
        "scope-viewer-student@example.com",
        first_name="Widziany",
        last_name="Kursant",
    )
    school = create_school("OSK Zakres Widok")
    category = get_category("B")
    create_membership(
        viewer,
        school,
        {**EMPTY_WORK_PERMISSIONS, "canViewLessons": True},
    )
    other_membership = create_membership(
        create_user("scope-viewer-instructor@example.com"),
        school,
        INSTRUCTOR_WORK_PERMISSIONS,
        categories=["B"],
    )
    enrollment = create_enrollment(
        user=student,
        school=school,
        category="B",
        course_label="Standardowy",
        status="ACTIVE",
        assigned_instructor=other_membership,
        assigned_instructor_at=timezone.now() - timedelta(days=1),
        started_at=timezone.localdate(),
    )
    lesson = create_driving_lesson(
        enrollment=enrollment,
        school=school,
        instructor=other_membership,
        category=category,
        starts_at=timezone.now() + timedelta(hours=1),
        ends_at=timezone.now() + timedelta(hours=2, minutes=30),
    )

    client = authenticated_client(viewer)

    response = client.get(f"/api/v1/schools/memberships/{school.uuid}/dashboard/")

    assert response.status_code == 200
    assert response.data["upcomingLessons"] == []

    viewer_membership = school.staff_memberships.get(user=viewer)
    viewer_membership.data_scope = SchoolStaffDataScope.SCHOOL
    viewer_membership.save(update_fields=["data_scope"])

    response = client.get(f"/api/v1/schools/memberships/{school.uuid}/dashboard/")

    assert response.status_code == 200
    assert [item["uuid"] for item in response.data["upcomingLessons"]] == [str(lesson.uuid)]


def test_school_dashboard_returns_students_waiting_for_instructor():
    manager = create_user("waiting-dashboard-manager@example.com")
    student = create_user(
        "waiting-dashboard-student@example.com",
        first_name="Anna",
        last_name="Czekająca",
        phone="+48 511 777 888",
    )
    assigned_student = create_user("waiting-dashboard-assigned@example.com")
    preferred_instructor = create_user(
        "waiting-dashboard-preferred@example.com",
        first_name="Marta",
        last_name="Preferowana",
    )
    proposed_instructor = create_user(
        "waiting-dashboard-proposed@example.com",
        first_name="Adam",
        last_name="Alternatywny",
    )
    school = create_school("OSK Kolejka Dashboard")
    create_membership(manager, school, MANAGER_WORK_PERMISSIONS)
    preferred_membership = create_membership(
        preferred_instructor,
        school,
        INSTRUCTOR_WORK_PERMISSIONS,
        categories=["B"],
    )
    proposed_membership = create_membership(
        proposed_instructor,
        school,
        INSTRUCTOR_WORK_PERMISSIONS,
        categories=["B"],
    )
    waiting_enrollment = create_enrollment(
        user=student,
        school=school,
        category="B",
        course_label="Kurs standardowy",
        status="ACTIVE",
        preferred_instructor=preferred_membership,
        started_at=timezone.localdate() - timedelta(days=9),
    )
    InstructorAssignmentProposal.objects.create(
        enrollment=waiting_enrollment,
        school=school,
        proposed_instructor=proposed_membership,
        previous_preferred_instructor=preferred_membership,
        created_by=manager,
        reason=InstructorAssignmentProposalReason.LONG_WAIT,
        expires_at=timezone.now() + timedelta(days=2),
    )
    create_enrollment(
        user=assigned_student,
        school=school,
        category="B",
        status="ACTIVE",
        assigned_instructor=preferred_membership,
        started_at=timezone.localdate() - timedelta(days=12),
    )

    client = authenticated_client(manager)

    response = client.get(f"/api/v1/schools/memberships/{school.uuid}/dashboard/")

    assert response.status_code == 200
    assert len(response.data["studentsWaitingForInstructor"]) == 1
    assert response.data["studentsWaitingForInstructorCount"] == 1
    item = response.data["studentsWaitingForInstructor"][0]
    assert item["uuid"] == str(waiting_enrollment.uuid)
    assert item["fullName"] == "Anna Czekająca"
    assert item["phoneNumber"] == "+48 511 777 888"
    assert item["courseLabel"] == "Kurs standardowy"
    assert item["waitingDays"] == 9
    assert (
        item["waitingForLabel"] == "Oczekuje na przypisanie, wskazany instruktor: Marta Preferowana"
    )
    assert item["preferredInstructorName"] == "Marta Preferowana"
    assert item["activeProposal"]["proposedInstructorName"] == "Adam Alternatywny"
    assert item["actionHint"] == "Poczekaj na decyzję kursanta albo anuluj propozycję."


def test_dashboard_waiting_count_is_the_real_total_not_the_capped_preview():
    # The queue KPI is the true population, while the preview list stops at 6;
    # a count stalled at 6 would hide the backlog.
    manager = create_user("waiting-count-manager@example.com")
    school = create_school("OSK Kolejka Licznik")
    create_membership(manager, school, MANAGER_WORK_PERMISSIONS)
    for index in range(7):
        student = create_user(f"waiting-count-student-{index}@example.com")
        create_enrollment(
            user=student,
            school=school,
            category="B",
            status="ACTIVE",
            started_at=timezone.localdate() - timedelta(days=index + 1),
        )

    client = authenticated_client(manager)

    response = client.get(f"/api/v1/schools/memberships/{school.uuid}/dashboard/")

    assert response.status_code == 200
    assert len(response.data["studentsWaitingForInstructor"]) == 6
    assert response.data["studentsWaitingForInstructorCount"] == 7


def test_school_dashboard_returns_students_without_first_lesson():
    manager = create_user("first-lesson-manager@example.com")
    instructor = create_user(
        "first-lesson-instructor@example.com",
        first_name="Adam",
        last_name="Instruktor",
    )
    student = create_user(
        "first-lesson-student@example.com",
        first_name="Ola",
        last_name="Startowa",
        phone="+48 511 222 333",
    )
    scheduled_student = create_user("first-lesson-scheduled@example.com")
    completed_student = create_user("first-lesson-completed@example.com")
    unassigned_student = create_user("first-lesson-unassigned@example.com")
    school = create_school("OSK Pierwsze Jazdy")
    assigned_at = timezone.now() - timedelta(days=4)
    instructor_membership = create_membership(
        instructor,
        school,
        INSTRUCTOR_WORK_PERMISSIONS,
        categories=["B"],
    )
    create_membership(manager, school, MANAGER_WORK_PERMISSIONS)
    missing_first_lesson = create_enrollment(
        user=student,
        school=school,
        category="B",
        course_label="Kurs standardowy",
        status="ACTIVE",
        assigned_instructor=instructor_membership,
        assigned_instructor_at=assigned_at,
        started_at=timezone.localdate() - timedelta(days=6),
    )
    create_enrollment(
        user=scheduled_student,
        school=school,
        category="B",
        status="ACTIVE",
        assigned_instructor=instructor_membership,
        assigned_instructor_at=assigned_at,
        started_at=timezone.localdate() - timedelta(days=6),
        next_lesson_at=timezone.now() + timedelta(days=2),
    )
    create_enrollment(
        user=completed_student,
        school=school,
        category="B",
        status="ACTIVE",
        assigned_instructor=instructor_membership,
        assigned_instructor_at=assigned_at,
        started_at=timezone.localdate() - timedelta(days=6),
        last_lesson_at=timezone.now() - timedelta(days=1),
    )
    create_enrollment(
        user=unassigned_student,
        school=school,
        category="B",
        status="ACTIVE",
        started_at=timezone.localdate() - timedelta(days=6),
    )

    client = authenticated_client(manager)

    response = client.get(f"/api/v1/schools/memberships/{school.uuid}/dashboard/")

    assert response.status_code == 200
    assert len(response.data["studentsWithoutFirstLesson"]) == 1
    assert response.data["studentsWithoutFirstLessonCount"] == 1
    item = response.data["studentsWithoutFirstLesson"][0]
    assert item["uuid"] == str(missing_first_lesson.uuid)
    assert item["fullName"] == "Ola Startowa"
    assert item["phoneNumber"] == "+48 511 222 333"
    assert item["courseLabel"] == "Kurs standardowy"
    assert item["assignedInstructorName"] == "Adam Instruktor"
    assert item["daysSinceInstructorAssigned"] == 4
    # The card is late on the inbox's deadline for the same case, not on a count of its own.
    assert item["dueAt"] == assigned_at + timedelta(days=3)

    # The card's full list is the roster filtered to the same learners.
    roster = client.get(
        f"/api/v1/schools/memberships/{school.uuid}/students/",
        {"progress": "first_lesson_pending"},
    )
    assert roster.status_code == 200
    assert [row["uuid"] for row in roster.data["items"]] == [str(missing_first_lesson.uuid)]


def test_students_without_first_lesson_hides_other_branch_for_branch_scoped_office():
    # An office member scoped to one branch must not see contact
    # data for students assigned to instructors from the school's other
    # branches, while their own branch stays visible.
    office_worker = create_user("first-lesson-office@example.com")
    own_branch_instructor = create_user(
        "first-lesson-own-branch-instructor@example.com",
        first_name="Ewa",
        last_name="Zachodnia",
    )
    other_branch_instructor = create_user(
        "first-lesson-other-branch-instructor@example.com",
        first_name="Piotr",
        last_name="Wschodni",
    )
    own_branch_student = create_user(
        "first-lesson-own-branch-student@example.com",
        first_name="Kasia",
        last_name="Swoja",
        phone="+48 511 000 111",
    )
    other_branch_student = create_user(
        "first-lesson-other-branch-student@example.com",
        first_name="Tomasz",
        last_name="Obcy",
        phone="+48 511 999 222",
    )
    school = create_school("OSK Oddziały Pierwsze Jazdy")
    own_branch = Branch.objects.create(school=school, name="Zachodni")
    other_branch = Branch.objects.create(school=school, name="Wschodni")
    own_branch_instructor_membership = create_membership(
        own_branch_instructor,
        school,
        INSTRUCTOR_WORK_PERMISSIONS,
        categories=["B"],
    )
    other_branch_instructor_membership = create_membership(
        other_branch_instructor,
        school,
        INSTRUCTOR_WORK_PERMISSIONS,
        categories=["B"],
    )
    office_membership = create_membership(
        office_worker,
        school,
        OFFICE_WORK_PERMISSIONS,
        data_scope=SchoolStaffDataScope.BRANCHES,
    )
    office_membership.branches.set([own_branch])
    assigned_at = timezone.now() - timedelta(days=4)
    own_branch_enrollment = create_enrollment(
        user=own_branch_student,
        school=school,
        branch=own_branch,
        category="B",
        course_label="Kurs standardowy",
        status="ACTIVE",
        assigned_instructor=own_branch_instructor_membership,
        assigned_instructor_at=assigned_at,
        started_at=timezone.localdate() - timedelta(days=6),
    )
    create_enrollment(
        user=other_branch_student,
        school=school,
        branch=other_branch,
        category="B",
        status="ACTIVE",
        assigned_instructor=other_branch_instructor_membership,
        assigned_instructor_at=assigned_at,
        started_at=timezone.localdate() - timedelta(days=6),
    )

    client = authenticated_client(office_worker)

    response = client.get(f"/api/v1/schools/memberships/{school.uuid}/dashboard/")

    assert response.status_code == 200
    assert response.data["studentsWithoutFirstLessonCount"] == 1
    assert len(response.data["studentsWithoutFirstLesson"]) == 1
    item = response.data["studentsWithoutFirstLesson"][0]
    assert item["uuid"] == str(own_branch_enrollment.uuid)
    assert item["fullName"] == "Kasia Swoja"
    assert item["phoneNumber"] == "+48 511 000 111"


def test_students_without_first_lesson_stays_school_wide_for_school_wide_office():
    # Regression guard: an office member without branch scoping (the common
    # single-branch school) must keep seeing the whole school, matching the
    # behaviour ``get_students_waiting_for_instructor`` already had.
    office_worker = create_user("first-lesson-all-branches-office@example.com")
    instructor_a = create_user(
        "first-lesson-all-branches-instructor-a@example.com",
        first_name="Ala",
        last_name="Jedna",
    )
    instructor_b = create_user(
        "first-lesson-all-branches-instructor-b@example.com",
        first_name="Bartek",
        last_name="Dwa",
    )
    student_a = create_user("first-lesson-all-branches-student-a@example.com")
    student_b = create_user("first-lesson-all-branches-student-b@example.com")
    school = create_school("OSK Cała Szkoła Pierwsze Jazdy")
    branch_a = Branch.objects.create(school=school, name="Oddział A")
    branch_b = Branch.objects.create(school=school, name="Oddział B")
    instructor_a_membership = create_membership(
        instructor_a,
        school,
        INSTRUCTOR_WORK_PERMISSIONS,
        categories=["B"],
    )
    instructor_b_membership = create_membership(
        instructor_b,
        school,
        INSTRUCTOR_WORK_PERMISSIONS,
        categories=["B"],
    )
    create_membership(office_worker, school, OFFICE_WORK_PERMISSIONS)
    assigned_at = timezone.now() - timedelta(days=4)
    create_enrollment(
        user=student_a,
        school=school,
        branch=branch_a,
        category="B",
        status="ACTIVE",
        assigned_instructor=instructor_a_membership,
        assigned_instructor_at=assigned_at,
        started_at=timezone.localdate() - timedelta(days=6),
    )
    create_enrollment(
        user=student_b,
        school=school,
        branch=branch_b,
        category="B",
        status="ACTIVE",
        assigned_instructor=instructor_b_membership,
        assigned_instructor_at=assigned_at,
        started_at=timezone.localdate() - timedelta(days=6),
    )

    client = authenticated_client(office_worker)

    response = client.get(f"/api/v1/schools/memberships/{school.uuid}/dashboard/")

    assert response.status_code == 200
    assert response.data["studentsWithoutFirstLessonCount"] == 2


def test_school_dashboard_returns_pending_instructor_proposals():
    manager = create_user(
        "proposal-dashboard-manager@example.com",
        first_name="Maria",
        last_name="Biuro",
    )
    current_instructor = create_user(
        "proposal-current-instructor@example.com",
        first_name="Ewa",
        last_name="Poprzednia",
    )
    proposed_instructor = create_user(
        "proposal-new-instructor@example.com",
        first_name="Jan",
        last_name="Nowy",
    )
    student = create_user(
        "proposal-student@example.com",
        first_name="Marta",
        last_name="Czekająca",
        phone="+48 512 333 444",
    )
    accepted_student = create_user("proposal-accepted-student@example.com")
    expired_student = create_user("proposal-expired-student@example.com")
    school = create_school("OSK Propozycji")
    create_membership(manager, school, MANAGER_WORK_PERMISSIONS)
    current_membership = create_membership(
        current_instructor,
        school,
        INSTRUCTOR_WORK_PERMISSIONS,
        categories=["B"],
    )
    proposed_membership = create_membership(
        proposed_instructor,
        school,
        INSTRUCTOR_WORK_PERMISSIONS,
        categories=["B"],
    )
    enrollment = create_enrollment(
        user=student,
        school=school,
        category="B",
        course_label="Kurs standardowy",
        status="ACTIVE",
        assigned_instructor=current_membership,
        assigned_instructor_at=timezone.now() - timedelta(days=8),
        started_at=timezone.localdate() - timedelta(days=12),
    )
    active_proposal = InstructorAssignmentProposal.objects.create(
        enrollment=enrollment,
        school=school,
        proposed_instructor=proposed_membership,
        previous_assigned_instructor=current_membership,
        created_by=manager,
        reason=InstructorAssignmentProposalReason.NO_AVAILABILITY,
        message="Jan ma wolne terminy popołudniami.",
        expires_at=timezone.now() + timedelta(days=2),
    )
    accepted_enrollment = create_enrollment(
        user=accepted_student,
        school=school,
        category="B",
        status="ACTIVE",
        assigned_instructor=current_membership,
        started_at=timezone.localdate() - timedelta(days=12),
    )
    InstructorAssignmentProposal.objects.create(
        enrollment=accepted_enrollment,
        school=school,
        proposed_instructor=proposed_membership,
        previous_assigned_instructor=current_membership,
        created_by=manager,
        status=InstructorAssignmentProposalStatus.ACCEPTED,
        expires_at=timezone.now() + timedelta(days=2),
    )
    expired_enrollment = create_enrollment(
        user=expired_student,
        school=school,
        category="B",
        status="ACTIVE",
        assigned_instructor=current_membership,
        started_at=timezone.localdate() - timedelta(days=12),
    )
    InstructorAssignmentProposal.objects.create(
        enrollment=expired_enrollment,
        school=school,
        proposed_instructor=proposed_membership,
        previous_assigned_instructor=current_membership,
        created_by=manager,
        expires_at=timezone.now() - timedelta(hours=1),
    )

    client = authenticated_client(manager)

    response = client.get(f"/api/v1/schools/memberships/{school.uuid}/dashboard/")

    assert response.status_code == 200
    assert len(response.data["pendingInstructorProposals"]) == 1
    item = response.data["pendingInstructorProposals"][0]
    assert item["uuid"] == str(active_proposal.uuid)
    assert item["enrollmentUuid"] == str(enrollment.uuid)
    assert item["studentName"] == "Marta Czekająca"
    assert item["studentPhone"] == "+48 512 333 444"
    assert item["courseLabel"] == "Kurs standardowy"
    assert item["proposedInstructorName"] == "Jan Nowy"
    assert item["previousAssignedInstructorName"] == "Ewa Poprzednia"
    assert item["reason"] == InstructorAssignmentProposalReason.NO_AVAILABILITY
    assert item["reasonLabel"] == "Brak wolnych terminów"
    assert item["message"] == "Jan ma wolne terminy popołudniami."
    assert item["createdByName"] == "Maria Biuro"
    assert item["daysUntilExpires"] == 2


def test_school_dashboard_today_count_matches_the_lessons_overview_for_each_role():
    owner = create_user("today-count-owner@example.com")
    instructor = create_user("today-count-instructor@example.com")
    other_instructor = create_user("today-count-other@example.com")
    student = create_user("today-count-student@example.com")
    school = create_school("OSK Licznik Dzisiaj")
    category = get_category("B")
    create_membership(
        owner,
        school,
        {**OWNER_WORK_PERMISSIONS, "canTeachLessons": False},
    )
    instructor_membership = create_membership(
        instructor, school, INSTRUCTOR_WORK_PERMISSIONS, categories=["B"]
    )
    other_membership = create_membership(
        other_instructor, school, INSTRUCTOR_WORK_PERMISSIONS, categories=["B"]
    )
    enrollment = create_enrollment(
        user=student,
        school=school,
        category="B",
        course_label="Standardowy",
        status="ACTIVE",
        started_at=timezone.localdate(),
    )
    # Still running now, whatever the hour the suite runs at.
    today_local_start, _ = get_local_day_bounds(timezone.localdate())
    starts_at = max(
        timezone.now() - timedelta(minutes=30),
        today_local_start + timedelta(seconds=1),
    )
    for membership, status in (
        (instructor_membership, DrivingLessonStatus.SCHEDULED),
        (other_membership, DrivingLessonStatus.SCHEDULED),
        (other_membership, DrivingLessonStatus.CANCELLED),
    ):
        create_driving_lesson(
            enrollment=enrollment,
            school=school,
            instructor=membership,
            category=category,
            status=status,
            starts_at=starts_at,
            ends_at=starts_at + timedelta(minutes=90),
        )

    def today_counts(user):
        client = authenticated_client(user)
        dashboard = client.get(f"/api/v1/schools/memberships/{school.uuid}/dashboard/")
        overview = client.get(
            f"/api/v1/schools/memberships/{school.uuid}/lessons/",
            {"status": "SCHEDULED", "term": "today", "limit": 1},
        )
        assert dashboard.status_code == 200
        assert overview.status_code == 200
        return dashboard.data["todayLessonsCount"], overview.data["totalCount"]

    assert today_counts(owner) == (2, 2)
    assert today_counts(instructor) == (1, 1)


def test_school_dashboard_returns_instructor_today_lessons():
    instructor = create_user(
        "today-instructor@example.com",
        first_name="Adam",
        last_name="Dzisiejszy",
    )
    other_instructor = create_user("today-other-instructor@example.com")
    student = create_user(
        "today-student@example.com",
        first_name="Kasia",
        last_name="Kursantka",
        phone="+48 501 222 333",
    )
    school = create_school("OSK Dzisiaj")
    category = get_category("B")
    membership = create_membership(
        instructor,
        school,
        INSTRUCTOR_WORK_PERMISSIONS,
        categories=["B"],
    )
    other_membership = create_membership(
        other_instructor,
        school,
        INSTRUCTOR_WORK_PERMISSIONS,
        categories=["B"],
    )
    today_at_10 = timezone.make_aware(
        datetime.combine(timezone.localdate(), time(hour=10)),
    )
    # Closing a lesson requires it to have started, so this marker is anchored to
    # `timezone.now()` within today's bounds instead of a fixed hour.
    today_local_start, _today_local_end = get_local_day_bounds(timezone.localdate())
    today_at_12 = max(
        timezone.now() - timedelta(minutes=30),
        today_local_start + timedelta(seconds=1),
    )
    today_at_12_time_label = timezone.localtime(today_at_12).strftime("%H:%M:%S")
    tomorrow_at_10 = today_at_10 + timedelta(days=1)
    yesterday_at_10 = today_at_10 - timedelta(days=1)
    enrollment = create_enrollment(
        user=student,
        school=school,
        category="B",
        course_label="Standardowy",
        status="ACTIVE",
        assigned_instructor=membership,
        assigned_instructor_at=timezone.now() - timedelta(days=1),
        started_at=timezone.localdate(),
        next_lesson_at=today_at_12,
        practice_done=6,
        practice_required=30,
    )
    create_driving_lesson(
        enrollment=enrollment,
        school=school,
        instructor=membership,
        category=category,
        starts_at=today_at_12,
        ends_at=today_at_12 + timedelta(minutes=90),
    )
    create_driving_lesson(
        enrollment=enrollment,
        school=school,
        instructor=membership,
        category=category,
        starts_at=tomorrow_at_10,
        ends_at=tomorrow_at_10 + timedelta(minutes=90),
    )
    create_driving_lesson(
        enrollment=enrollment,
        school=school,
        instructor=membership,
        category=category,
        starts_at=yesterday_at_10,
        ends_at=yesterday_at_10 + timedelta(minutes=90),
        topic="MANEUVERS",
    )
    create_driving_lesson(
        enrollment=enrollment,
        school=school,
        instructor=other_membership,
        category=category,
        starts_at=today_at_10,
        ends_at=today_at_10 + timedelta(minutes=90),
    )

    client = authenticated_client(instructor)

    response = client.get(f"/api/v1/schools/memberships/{school.uuid}/dashboard/")

    assert response.status_code == 200
    assert len(response.data["myTodayLessons"]) == 1
    today_lesson = response.data["myTodayLessons"][0]
    assert today_lesson["studentName"] == "Kasia Kursantka"
    assert today_lesson["studentPhone"] == "+48 501 222 333"
    assert today_lesson["startTime"] == today_at_12_time_label
    assert today_lesson["canComplete"] is True
    assert today_lesson["canMarkNoShow"] is True
    assert len(response.data["myPendingLessons"]) == 1
    pending_lesson = response.data["myPendingLessons"][0]
    assert pending_lesson["studentName"] == "Kasia Kursantka"
    assert pending_lesson["topic"] == "MANEUVERS"
    assert pending_lesson["startTime"] == "10:00:00"
    assert pending_lesson["canComplete"] is True
    assert pending_lesson["canMarkNoShow"] is True
    assert len(response.data["myStudents"]) == 1
    my_student = response.data["myStudents"][0]
    assert my_student["fullName"] == "Kasia Kursantka"
    assert my_student["phoneNumber"] == "+48 501 222 333"
    assert my_student["category"] == "B"
    assert my_student["practice"] == {"done": 6, "required": 30}
    assert response.data["studentsWaitingForInstructor"] == []
    assert response.data["studentsWithoutFirstLesson"] == []
    assert response.data["pendingInstructorProposals"] == []


def test_the_students_tile_matches_the_roster_it_links_to_for_an_instructor():
    """The tile on the school hub and the roster one click away
    used to disagree, because the tile counted the whole school regardless of
    who asked."""
    instructor = create_user("tile-instructor@example.com")
    other_student = create_user("tile-other-student@example.com")
    my_student = create_user("tile-my-student@example.com")
    school = create_school("OSK Kafel")
    membership = create_membership(
        instructor,
        school,
        INSTRUCTOR_WORK_PERMISSIONS,
        categories=["B"],
    )
    # Somebody else's active student: counts toward the school, not this
    # instructor's own tile.
    create_enrollment(
        user=other_student,
        school=school,
        category="B",
        course_label="Standardowy",
        status="ACTIVE",
        instructor_name="",
        started_at=timezone.localdate(),
    )
    create_enrollment(
        user=my_student,
        school=school,
        category="B",
        course_label="Standardowy",
        status="ACTIVE",
        assigned_instructor=membership,
        assigned_instructor_at=timezone.now(),
        instructor_name="Ten Instruktor",
        started_at=timezone.localdate(),
    )

    client = authenticated_client(instructor)

    dashboard = client.get(f"/api/v1/schools/memberships/{school.uuid}/dashboard/")
    roster = client.get(f"/api/v1/schools/memberships/{school.uuid}/students/")

    assert dashboard.status_code == 200
    assert roster.status_code == 200
    assert dashboard.data["students"]["activeStudents"] == 1
    assert dashboard.data["students"]["activeStudents"] == roster.data["totalCount"]


def test_school_dashboard_requires_school_membership():
    user = create_user("dashboard-outside@example.com")
    school = create_school("OSK Dashboard Private")
    client = authenticated_client(user)

    response = client.get(f"/api/v1/schools/memberships/{school.uuid}/dashboard/")

    assert response.status_code == 404


def test_school_dashboard_includes_announcement_preview():
    user = create_user("dashboard-ann@example.com")
    school = create_school("OSK Dashboard Ogłoszeń")
    create_membership(user, school, MANAGER_WORK_PERMISSIONS)
    SchoolAnnouncement.objects.create(
        school=school,
        author=user,
        title="Przypięte ogłoszenie dashboardowe",
        content="To ogłoszenie powinno pojawić się w podglądzie dashboardu szkoły.",
        pinned=True,
    )

    client = authenticated_client(user)

    response = client.get(f"/api/v1/schools/memberships/{school.uuid}/dashboard/")

    assert response.status_code == 200
    assert response.data["announcements"]["items"][0]["title"] == (
        "Przypięte ogłoszenie dashboardowe"
    )
    assert response.data["announcements"]["items"][0]["preview"]


def _create_theory_question(external_id="nav-theory-1"):
    return Question.objects.create(
        external_id=external_id,
        scope="basic",
        points=1,
        text="Czy wolno tu zawrócić?",
        correct_answer=AnswerKey.YES,
    )


def test_dashboard_nav_state_reports_no_theory_activity_for_a_fresh_account():
    user = create_user()
    client = authenticated_client(user)

    response = client.get("/api/v1/dashboard/nav/")

    assert response.status_code == 200
    assert response.data["hasTheoryActivity"] is False


def test_dashboard_nav_state_reports_theory_activity_after_one_practice_answer():
    user = create_user()
    TheoryPracticeAnswer.objects.create(
        user=user,
        question=_create_theory_question(),
        selected_answer=AnswerKey.YES,
        is_correct=True,
    )
    client = authenticated_client(user)

    response = client.get("/api/v1/dashboard/nav/")

    assert response.data["hasTheoryActivity"] is True


def test_dashboard_nav_state_counts_a_started_exam_as_theory_activity():
    # An exam session with no answers yet is still somebody who opened theory,
    # so the home screen owes them the block rather than a starting point.
    user = create_user()
    ExamSession.objects.create(user=user)
    client = authenticated_client(user)

    response = client.get("/api/v1/dashboard/nav/")

    assert response.data["hasTheoryActivity"] is True


def test_dashboard_nav_state_keeps_a_closed_course_for_the_home_screen():
    graduate = create_user("nav-graduate@example.com")
    lapsed = create_user("nav-lapsed@example.com")
    school = create_school()
    for user, closed_at in ((graduate, timezone.now()), (lapsed, None)):
        create_enrollment(
            user=user,
            school=school,
            category="B",
            status="INACTIVE",
            started_at=date(2026, 1, 10),
            closed_at=closed_at,
            closure_reason="COMPLETED" if closed_at else "",
        )

    graduate_state = authenticated_client(graduate).get("/api/v1/dashboard/nav/")
    lapsed_state = authenticated_client(lapsed).get("/api/v1/dashboard/nav/")

    assert graduate_state.data["hasEnrollments"] is True
    # An inactive course nobody closed is not a finished training.
    assert lapsed_state.data["hasEnrollments"] is False


def test_the_operations_tile_counts_what_the_inbox_holds_and_nothing_for_a_reader_it_refuses():
    from apps.schools.models import LessonOfficialEntryStatus
    from tests.schools.lessons.factories import LessonOfficialEntryFactory

    entry = LessonOfficialEntryFactory(
        status=LessonOfficialEntryStatus.DRAFT,
        ended_at=timezone.now() - timedelta(hours=200),
    )
    school = entry.school
    owner = create_user("tile-inbox-owner@example.com")
    create_membership(owner, school, OWNER_WORK_PERMISSIONS)
    instructor = create_user("tile-inbox-instructor@example.com")
    create_membership(instructor, school, INSTRUCTOR_WORK_PERMISSIONS, categories=["B"])
    base = f"/api/v1/schools/memberships/{school.uuid}"

    owner_client = authenticated_client(owner)
    inbox = owner_client.get(f"{base}/operations/inbox/").data["counts"]
    tile = owner_client.get(f"{base}/dashboard/").data
    overdue = next(row["count"] for row in inbox["byBucket"] if row["bucket"] == "OVERDUE")

    assert overdue >= 1
    assert (tile["operationsInboxCount"], tile["operationsInboxOverdueCount"]) == (
        inbox["total"],
        overdue,
    )

    instructor_client = authenticated_client(instructor)
    assert instructor_client.get(f"{base}/operations/inbox/").status_code == 403
    tile = instructor_client.get(f"{base}/dashboard/").data
    assert tile["operationsInboxCount"] is None
    assert tile["operationsInboxOverdueCount"] is None


def test_the_vehicles_tile_counts_cars_whose_papers_need_a_look():
    manager = create_user("tile-fleet-papers@example.com")
    school = create_school("OSK Kafel Terminy")
    create_membership(manager, school, MANAGER_WORK_PERMISSIONS)
    category = get_category("B")
    today = timezone.localdate()
    far = today + timedelta(days=200)
    papers = {"inspection_valid_until": far, "insurance_valid_until": far}
    create_vehicle(school, category, **papers)
    create_vehicle(
        school, category, **{**papers, "autocasco_valid_until": today + timedelta(days=30)}
    )
    create_vehicle(school, category, **{**papers, "insurance_valid_until": None})
    create_vehicle(
        school,
        category,
        status=SchoolVehicleStatus.SERVICE,
        **{**papers, "inspection_valid_until": today - timedelta(days=1)},
    )
    # Autocasco is optional, and a retired car is off the road.
    create_vehicle(school, category, **{**papers, "autocasco_valid_until": None})
    create_vehicle(school, category, status=SchoolVehicleStatus.RETIRED)

    response = authenticated_client(manager).get(
        f"/api/v1/schools/memberships/{school.uuid}/dashboard/"
    )

    assert response.data["vehicles"]["documentsDueCount"] == 3
