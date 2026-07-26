"""L26-KOM-03 — message wording a school can edit.

The rule that matters: **no free interpolation**. A template may use a closed
list of placeholders per message type, and a typo fails when the manager writes
it — not silently at three in the morning when a reminder goes out.
"""

from datetime import timedelta

import pytest
from django.utils import timezone
from rest_framework.exceptions import ValidationError as DRFValidationError

from apps.schools.models import (
    CourseEnrollment,
    DrivingLesson,
    DrivingLessonStatus,
    SchoolMessageTemplate,
    SchoolMessageTemplateKind,
    SchoolStaffMembership,
    SchoolVehicle,
)
from apps.schools.permissions import INSTRUCTOR_WORK_PERMISSIONS
from apps.schools.services.lesson_reminders import generate_lesson_reminders
from apps.schools.services.message_templates import (
    build_template_list,
    get_template,
    render_template,
    upsert_template,
    validate_template_body,
)
from apps.users.models.notifications import (
    UserNotification,
    UserNotificationType,
)
from tests.helpers.schools import create_school, create_user, get_category

pytestmark = pytest.mark.django_db


def test_an_unknown_placeholder_is_refused_when_it_is_written():
    school = create_school("OSK Szablony")

    with pytest.raises(DRFValidationError) as error:
        upsert_template(
            school,
            kind=SchoolMessageTemplateKind.LESSON_REMINDER,
            title="Przypomnienie",
            body="Jazda {data} o {godzinaa}.",
        )

    assert "godzinaa" in str(error.value)


def test_allowed_placeholders_pass_validation():
    validate_template_body(
        SchoolMessageTemplateKind.LESSON_REMINDER,
        "{imie}, jazda {data} o {godzina} z {instruktor} w {szkola}.",
    )


def test_a_missing_value_renders_empty_instead_of_failing():
    """A message short of one word beats a message that never went out."""
    assert render_template("Jazda {data} o {godzina}.", {"data": "01.02.2026"}) == (
        "Jazda 01.02.2026 o ."
    )


def test_without_a_custom_template_the_school_gets_the_default():
    school = create_school("OSK Szablony Domyslne")

    title, body = get_template(school, SchoolMessageTemplateKind.LESSON_REMINDER)

    assert title
    assert "{data}" in body
    rows = build_template_list(school)["templates"]
    assert rows[0]["isCustom"] is False


def test_the_reminder_uses_the_schools_own_wording():
    school = create_school("OSK Szablony Wlasne")
    SchoolMessageTemplate.objects.create(
        school=school,
        kind=SchoolMessageTemplateKind.LESSON_REMINDER,
        title="Do zobaczenia!",
        body="{imie}, widzimy się {data} o {godzina}.",
    )
    student = create_user(f"template-student-{school.pk}@example.com", first_name="Ola")
    enrollment = CourseEnrollment.objects.create(
        user=student,
        school=school,
        category="B",
        course_label="Standardowy",
        status="ACTIVE",
        started_at=timezone.localdate(),
    )
    instructor = SchoolStaffMembership.objects.create(
        user=create_user(f"template-instructor-{school.pk}@example.com"),
        school=school,
        position="Instruktor",
        permissions=INSTRUCTOR_WORK_PERMISSIONS,
        categories=["B"],
    )
    vehicle = SchoolVehicle.objects.create(
        school=school,
        license_category=get_category("B"),
        brand="Toyota",
        model="Yaris",
        year=2025,
    )
    starts_at = timezone.now() + timedelta(hours=10)
    DrivingLesson.objects.create(
        school=school,
        category=get_category("B"),
        enrollment=enrollment,
        instructor=instructor,
        vehicle=vehicle,
        status=DrivingLessonStatus.SCHEDULED,
        starts_at=starts_at,
        ends_at=starts_at + timedelta(hours=2),
    )

    generate_lesson_reminders()

    reminder = UserNotification.objects.get(user=student, type=UserNotificationType.LESSON_REMINDER)
    assert reminder.title == "Do zobaczenia!"
    assert reminder.message.startswith("Ola, widzimy się")
