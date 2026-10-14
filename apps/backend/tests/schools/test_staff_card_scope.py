"""The staff card's students and lessons: the reader's own student and lesson lists,
narrowed to the member on the card, never wider.
"""

from datetime import date, timedelta

import pytest
from django.utils import timezone

from apps.schools.models import Branch, DrivingLessonStatus, SchoolStaffDataScope
from apps.schools.permissions import INSTRUCTOR_WORK_PERMISSIONS, OFFICE_WORK_PERMISSIONS
from tests.helpers.api import authenticated_client
from tests.helpers.schools import (
    create_driving_lesson,
    create_enrollment,
    create_membership,
    create_school,
    create_user,
    get_category,
)

pytestmark = pytest.mark.django_db


def _two_branch_card():
    school = create_school("OSK Karta Dwa Oddzialy")
    branch = Branch.objects.create(school=school, name="Mokotów")
    other_branch = Branch.objects.create(school=school, name="Praga")
    instructor = create_membership(
        create_user("card-two-branch-instructor@example.com"),
        school,
        INSTRUCTOR_WORK_PERMISSIONS,
        categories=["B"],
        data_scope=SchoolStaffDataScope.BRANCHES,
    )
    instructor.branches.set([branch, other_branch])
    lessons = {}
    for last_name, lesson_branch in (("Bliska", branch), ("Daleka", other_branch)):
        enrollment = create_enrollment(
            user=create_user(
                f"card-{last_name.lower()}@example.com", first_name="Anna", last_name=last_name
            ),
            school=school,
            branch=lesson_branch,
            assigned_instructor=instructor,
            started_at=date(2026, 1, 10),
        )
        for status, days in ((DrivingLessonStatus.SCHEDULED, 2), (DrivingLessonStatus.NO_SHOW, -2)):
            lessons[(last_name, status)] = create_driving_lesson(
                enrollment=enrollment,
                school=school,
                branch=lesson_branch,
                instructor=instructor,
                category=get_category("B"),
                status=status,
                starts_at=timezone.now() + timedelta(days=days),
            )
    return school, branch, instructor, lessons


def _card(reader, school, instructor):
    response = authenticated_client(reader.user).get(
        f"/api/v1/schools/memberships/{school.uuid}/staff/{instructor.user.uuid}/"
    )
    assert response.status_code == 200
    return response.data


def test_branch_office_sees_only_its_branch_students_and_lessons_on_a_two_branch_instructor_card():
    school, branch, instructor, lessons = _two_branch_card()
    other_branch = Branch.objects.get(school=school, name="Praga")
    colleague = create_membership(
        create_user("card-colleague@example.com"),
        school,
        INSTRUCTOR_WORK_PERMISSIONS,
        categories=["B"],
    )
    stand_in_enrollment = create_enrollment(
        user=create_user("card-zastepstwo@example.com", first_name="Ewa", last_name="Zastepstwo"),
        school=school,
        branch=other_branch,
        assigned_instructor=colleague,
        started_at=date(2026, 1, 10),
    )
    create_driving_lesson(
        enrollment=stand_in_enrollment,
        school=school,
        branch=other_branch,
        instructor=instructor,
        category=get_category("B"),
        starts_at=timezone.now() + timedelta(days=3),
    )
    office = create_membership(
        create_user("card-branch-office@example.com"),
        school,
        OFFICE_WORK_PERMISSIONS,
        data_scope=SchoolStaffDataScope.BRANCHES,
    )
    office.branches.set([branch])

    card = _card(office, school, instructor)

    assert card["activeStudentsCount"] == 1
    assert [student["fullName"] for student in card["activeStudents"]] == ["Anna Bliska"]
    assert card["upcomingLessonsCount"] == 1
    assert [lesson["uuid"] for lesson in card["upcomingLessons"]] == [
        str(lessons[("Bliska", DrivingLessonStatus.SCHEDULED)].uuid)
    ]
    assert [lesson["uuid"] for lesson in card["lessonHistory"]] == [
        str(lessons[("Bliska", DrivingLessonStatus.NO_SHOW)].uuid)
    ]
    assert "Daleka" not in str(card)
    assert "Zastepstwo" not in str(card)


def test_an_own_scoped_instructor_sees_every_student_and_lesson_on_their_own_card():
    school, _branch, instructor, _lessons = _two_branch_card()
    instructor.permissions = {**INSTRUCTOR_WORK_PERMISSIONS, "canViewStaff": True}
    instructor.data_scope = SchoolStaffDataScope.OWN
    instructor.save(update_fields=["permissions", "data_scope"])
    instructor.branches.clear()

    card = _card(instructor, school, instructor)

    assert card["activeStudentsCount"] == 2
    assert card["upcomingLessonsCount"] == 2
    assert len(card["lessonHistory"]) == 2


@pytest.mark.parametrize(
    ("permissions", "sees_students", "sees_lessons"),
    [
        ({"canViewStaff": True}, False, False),
        ({"canViewStaff": True, "canViewStudents": True}, True, False),
        ({"canViewStaff": True, "canViewLessons": True}, False, True),
        ({"canViewStaff": True, "canViewStudents": True, "canViewLessons": True}, True, True),
    ],
    ids=["staff-only", "students-only", "lessons-only", "both"],
)
def test_the_card_lists_students_and_lessons_only_with_the_key_for_each(
    permissions, sees_students, sees_lessons
):
    school, _branch, instructor, _lessons = _two_branch_card()
    reader = create_membership(
        create_user("card-keyed-reader@example.com"),
        school,
        permissions,
        data_scope=SchoolStaffDataScope.SCHOOL,
    )

    card = _card(reader, school, instructor)

    assert card["activeStudentsCount"] == (2 if sees_students else 0)
    assert len(card["activeStudents"]) == (2 if sees_students else 0)
    assert card["upcomingLessonsCount"] == (2 if sees_lessons else 0)
    assert len(card["upcomingLessons"]) == (2 if sees_lessons else 0)
    assert len(card["lessonHistory"]) == (2 if sees_lessons else 0)
