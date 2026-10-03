"""Every read of a course's card of conducted lessons, its print page and each archive included,
is one access-log event on the enrollment: who read it and from which address.
"""

import pytest
from django.db import IntegrityError, transaction
from django.test import override_settings
from rest_framework.settings import api_settings

from apps.schools.models import (
    DrivingLesson,
    LessonDocumentationAuditAction,
    LessonDocumentationAuditLog,
)
from apps.schools.permissions import INSTRUCTOR_WORK_PERMISSIONS, MANAGER_WORK_PERMISSIONS
from apps.schools.services.lesson_documentation import (
    get_lesson_documentation_audit_log_queryset,
    purge_lesson_documentation,
)
from tests.helpers.api import authenticated_client
from tests.helpers.schools import (
    create_lesson_fixture,
    create_membership,
    create_school,
    create_user,
)

pytestmark = pytest.mark.django_db


def _card_url(school, enrollment):
    return (
        f"/api/v1/schools/memberships/{school.uuid}/"
        f"students/{enrollment.uuid}/documentation-card/"
    )


def _card_reads(enrollment):
    return LessonDocumentationAuditLog.objects.filter(
        enrollment=enrollment, action=LessonDocumentationAuditAction.ENROLLMENT_CARD_VIEWED
    )


def test_reading_the_card_leaves_one_event_on_the_enrollment():
    _student, instructor_user, school, enrollment, instructor, _lesson = create_lesson_fixture()

    response = authenticated_client(instructor_user).get(
        _card_url(school, enrollment), HTTP_USER_AGENT="HeadlessChrome/140"
    )

    assert response.status_code == 200
    [event] = _card_reads(enrollment)
    assert event.actor == instructor_user
    assert event.membership == instructor
    assert event.school == school
    assert event.lesson is None
    assert event.user_agent == "HeadlessChrome/140"
    assert event.metadata == {"entryCount": 0}


@override_settings(REST_FRAMEWORK={**api_settings.user_settings, "NUM_PROXIES": 1})
def test_the_event_keeps_the_address_the_web_forwards_for_the_downloader():
    """The archive's print pages carry the downloader's X-Forwarded-For, and one trusted hop reads it."""
    _student, instructor_user, school, enrollment, _instructor, _lesson = create_lesson_fixture()

    authenticated_client(instructor_user).get(
        _card_url(school, enrollment), HTTP_X_FORWARDED_FOR="203.0.113.10"
    )

    [event] = _card_reads(enrollment)
    assert event.ip_address == "203.0.113.10"


def test_a_refused_read_leaves_no_event():
    _student, _instructor_user, school, enrollment, _instructor, _lesson = create_lesson_fixture()
    stranger = create_membership(
        create_user("card-log-stranger@example.com"),
        school,
        INSTRUCTOR_WORK_PERMISSIONS,
        categories=["B"],
    )

    response = authenticated_client(stranger.user).get(_card_url(school, enrollment))

    assert response.status_code == 403
    assert not _card_reads(enrollment).exists()


def test_another_schools_course_is_not_found_and_leaves_no_event():
    _student, _instructor_user, _school, enrollment, _instructor, _lesson = create_lesson_fixture()
    other_school = create_school("OSK Cudza Karta")
    other_manager = create_membership(
        create_user("card-log-other-manager@example.com"), other_school, MANAGER_WORK_PERMISSIONS
    )

    response = authenticated_client(other_manager.user).get(_card_url(other_school, enrollment))

    assert response.status_code == 404
    assert not _card_reads(enrollment).exists()


def test_the_per_lesson_log_does_not_list_card_reads():
    _student, instructor_user, school, enrollment, _instructor, lesson = create_lesson_fixture()
    manager = create_membership(
        create_user("card-log-manager@example.com"), school, MANAGER_WORK_PERMISSIONS
    )
    authenticated_client(instructor_user).get(_card_url(school, enrollment))

    logged = get_lesson_documentation_audit_log_queryset(
        membership=manager, lesson_uuid=lesson.uuid
    )

    assert _card_reads(enrollment).exists()
    assert not logged.filter(action=LessonDocumentationAuditAction.ENROLLMENT_CARD_VIEWED).exists()


def test_purging_the_course_documentation_takes_its_card_reads_too():
    _student, instructor_user, school, enrollment, _instructor, _lesson = create_lesson_fixture()
    authenticated_client(instructor_user).get(_card_url(school, enrollment))

    purge_lesson_documentation(
        lessons=DrivingLesson.objects.filter(enrollment=enrollment), enrollments=[enrollment.pk]
    )

    assert not _card_reads(enrollment).exists()


def test_an_event_names_a_lesson_or_an_enrollment():
    _student, _instructor_user, school, _enrollment, _instructor, _lesson = create_lesson_fixture()

    with pytest.raises(IntegrityError), transaction.atomic():
        LessonDocumentationAuditLog.objects.create(
            school=school, action=LessonDocumentationAuditAction.VIEWED
        )
