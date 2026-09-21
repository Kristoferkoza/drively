"""The bulk document download, reviewed as a way out for personal data.

One wrong filter here puts another school's learners in somebody's archive, so
each test asks the question from the side that would leak: two schools with
closed courses each, one person on both, the narrower roles, and the log lines
the request leaves behind. docs/development/document-export-security-review.md
names what else was checked and what was not.
"""

import logging
from datetime import date

import pytest
from django.utils import timezone

from apps.common.brand import EVENTS_LOGGER, REQUEST_LOGGER
from apps.schools.permissions import (
    EMPTY_WORK_PERMISSIONS,
    INSTRUCTOR_WORK_PERMISSIONS,
    MANAGER_WORK_PERMISSIONS,
)
from tests.helpers.api import authenticated_client
from tests.helpers.schools import (
    create_enrollment,
    create_membership,
    create_school,
    create_user,
)

pytestmark = pytest.mark.django_db

DOWNLOAD_URL = "/api/v1/schools/memberships/{uuid}/documents/bulk-export/download/"


def _closed_course(school, slug, *, instructor=None, first_name="Kursant"):
    user = create_user(f"security-{slug}-{school.pk}@example.com")
    user.first_name = first_name
    user.last_name = f"Nazwisko{slug.capitalize()}"
    user.save(update_fields=["first_name", "last_name"])
    return create_enrollment(
        user=user,
        school=school,
        category="B",
        course_label="Standardowy",
        status="ACTIVE",
        started_at=date(2026, 1, 10),
        closed_at=timezone.now(),
        assigned_instructor=instructor,
    )


def _selected(response):
    """Every course the answer names, exported or skipped."""
    return {str(course["enrollmentUuid"]) for course in response.data["courses"]} | {
        str(item["enrollmentUuid"]) for item in response.data["skipped"]
    }


def test_the_archive_holds_no_course_of_another_school():
    school = create_school("OSK Bezpieczny Eksport A")
    other_school = create_school("OSK Bezpieczny Eksport B")
    manager = create_membership(
        create_user("security-manager-a@example.com"), school, MANAGER_WORK_PERMISSIONS
    )
    ours = {_closed_course(school, "a1").uuid, _closed_course(school, "a2").uuid}
    _closed_course(other_school, "b1")
    _closed_course(other_school, "b2")

    response = authenticated_client(manager.user).get(DOWNLOAD_URL.format(uuid=school.uuid))

    assert response.status_code == 200
    assert _selected(response) == {str(uuid) for uuid in ours}


def test_one_person_on_two_schools_gets_only_the_school_they_asked_for():
    school = create_school("OSK Dwie Szkoly A")
    other_school = create_school("OSK Dwie Szkoly B")
    user = create_user("security-both@example.com")
    create_membership(user, school, MANAGER_WORK_PERMISSIONS)
    create_membership(user, other_school, MANAGER_WORK_PERMISSIONS)
    ours = _closed_course(school, "mine")
    theirs = _closed_course(other_school, "theirs")

    client = authenticated_client(user)
    first = client.get(DOWNLOAD_URL.format(uuid=school.uuid))
    second = client.get(DOWNLOAD_URL.format(uuid=other_school.uuid))

    assert _selected(first) == {str(ours.uuid)}
    assert _selected(second) == {str(theirs.uuid)}


def test_an_instructor_gets_a_narrower_archive_than_the_owner():
    school = create_school("OSK Role Eksport")
    owner = create_membership(
        create_user("security-owner@example.com"), school, MANAGER_WORK_PERMISSIONS
    )
    instructor = create_membership(
        create_user("security-instructor@example.com"), school, INSTRUCTOR_WORK_PERMISSIONS
    )
    mine = _closed_course(school, "taught", instructor=instructor)
    _closed_course(school, "untaught")

    owner_answer = authenticated_client(owner.user).get(DOWNLOAD_URL.format(uuid=school.uuid))
    instructor_answer = authenticated_client(instructor.user).get(
        DOWNLOAD_URL.format(uuid=school.uuid)
    )

    assert len(_selected(owner_answer)) == 2
    assert _selected(instructor_answer) == {str(mine.uuid)}


def test_without_students_view_the_answer_is_a_refusal_not_an_empty_archive():
    school = create_school("OSK Bez Kursantow")
    documents_only = create_membership(
        create_user("security-documents@example.com"),
        school,
        {**EMPTY_WORK_PERMISSIONS, "canViewDocuments": True},
    )
    _closed_course(school, "hidden")

    response = authenticated_client(documents_only.user).get(DOWNLOAD_URL.format(uuid=school.uuid))

    assert response.status_code == 403


def test_the_download_writes_no_learner_name_to_the_logs(caplog):
    school = create_school("OSK Logi Eksport")
    manager = create_membership(
        create_user("security-logs@example.com"), school, MANAGER_WORK_PERMISSIONS
    )
    enrollment = _closed_course(school, "logged", first_name="Zenobiusz")

    # The request and event loggers do not propagate, so the capture joins them.
    loggers = [
        logging.getLogger(name) for name in (REQUEST_LOGGER, EVENTS_LOGGER, "django.request")
    ]
    for logger in loggers:
        logger.addHandler(caplog.handler)
    try:
        with caplog.at_level(logging.DEBUG):
            response = authenticated_client(manager.user).get(DOWNLOAD_URL.format(uuid=school.uuid))
    finally:
        for logger in loggers:
            logger.removeHandler(caplog.handler)

    assert response.status_code == 200
    assert "Zenobiusz" in str(response.data)
    # Something was logged, so the absence below is a finding and not silence.
    assert caplog.records
    logged = caplog.text + " ".join(str(record.__dict__) for record in caplog.records)
    for secret in ("Zenobiusz", "NazwiskoLogged", enrollment.user.email):
        assert secret not in logged


def test_an_instructor_download_carries_no_settlement_even_as_a_missing_entry():
    """The download returns unavailable documents too, so the scope is the list itself."""
    school = create_school("OSK Rozliczenie Eksport")
    owner = create_membership(
        create_user("security-settlement-owner@example.com"), school, MANAGER_WORK_PERMISSIONS
    )
    instructor = create_membership(
        create_user("security-settlement-instructor@example.com"),
        school,
        INSTRUCTOR_WORK_PERMISSIONS,
    )
    _closed_course(school, "shared", instructor=instructor)

    def keys(membership):
        response = authenticated_client(membership.user).get(DOWNLOAD_URL.format(uuid=school.uuid))
        return {
            document["key"]
            for course in response.data["courses"]
            for document in course["documents"]
        }

    assert "settlement" in keys(owner)
    assert "settlement" not in keys(instructor)
