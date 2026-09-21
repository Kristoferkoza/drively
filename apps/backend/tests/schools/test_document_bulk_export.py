"""L26-DOC-09, the mass document export.

Asking the end-of-course question about a hundred courses at once. The point of
these tests is the three things a bulk path usually loses: the scope it selects
from, the permissions inside each package, and the promise that the number shown
before the start is the number produced at the end.
"""

from datetime import date, timedelta

import pytest
from django.utils import timezone

from apps.schools.models import CourseEnrollment
from apps.schools.permissions import (
    INSTRUCTOR_WORK_PERMISSIONS,
    MANAGER_WORK_PERMISSIONS,
)
from apps.schools.services.document_bulk_export import (
    MAX_COURSES_PER_DOWNLOAD,
    MAX_COURSES_PER_EXPORT,
    build_export_file_name,
)
from tests.helpers.api import authenticated_client
from tests.helpers.schools import (
    create_enrollment,
    create_membership,
    create_school,
    create_user,
)

pytestmark = pytest.mark.django_db

EXPORT_URL = "/api/v1/schools/memberships/{uuid}/documents/bulk-export/"
DOWNLOAD_URL = "/api/v1/schools/memberships/{uuid}/documents/bulk-export/download/"


def _membership(school, slug, permissions):
    return create_membership(
        create_user(f"bulk-{slug}-{school.pk}@example.com"),
        school,
        permissions,
        categories=["B"],
    )


def _client(membership):
    return authenticated_client(membership.user)


def _closed_enrollment(school, slug="a", *, days_ago=1, instructor=None):
    return create_enrollment(
        user=create_user(f"bulk-student-{slug}-{school.pk}@example.com"),
        school=school,
        category="B",
        course_label="Standardowy",
        status="ACTIVE",
        started_at=date(2026, 1, 10),
        closed_at=timezone.now() - timedelta(days=days_ago),
        assigned_instructor=instructor,
    )


def test_only_closed_courses_are_selected_by_default():
    school = create_school("OSK Eksport Zamkniete")
    manager = _membership(school, "manager", MANAGER_WORK_PERMISSIONS)
    _closed_enrollment(school, "closed")
    create_enrollment(
        user=create_user(f"bulk-open-{school.pk}@example.com"),
        school=school,
        category="B",
        course_label="Standardowy",
        status="ACTIVE",
        started_at=date(2026, 1, 10),
    )

    response = _client(manager).get(EXPORT_URL.format(uuid=school.uuid))

    assert response.status_code == 200
    assert response.data["courseCount"] + response.data["skippedCount"] == 1


def test_ready_only_skips_a_course_without_its_certificate_and_says_why():
    """ "Nothing here" and "not yet earned" are different answers, in bulk too.

    Asked for courses ready to archive, the export leaves out the one whose
    certificate the school has not issued, and repeats the package's own
    sentence rather than dropping the course from the report in silence.
    """
    school = create_school("OSK Eksport Pominiete")
    manager = _membership(school, "manager", MANAGER_WORK_PERMISSIONS)
    enrollment = _closed_enrollment(school, "no-certificate")

    response = _client(manager).get(EXPORT_URL.format(uuid=school.uuid), {"readyOnly": "true"})

    assert response.status_code == 200
    assert response.data["courseCount"] == 0
    assert response.data["skippedCount"] == 1
    skipped = response.data["skipped"][0]
    assert str(skipped["enrollmentUuid"]) == str(enrollment.uuid)
    assert "nie zostało jeszcze wydane" in skipped["reason"]


def test_without_ready_only_the_same_course_is_exported_rather_than_skipped():
    """The readiness rule is a filter, not a policy the export imposes."""
    school = create_school("OSK Eksport Bez Filtra")
    manager = _membership(school, "manager", MANAGER_WORK_PERMISSIONS)
    _closed_enrollment(school, "no-certificate")

    response = _client(manager).get(EXPORT_URL.format(uuid=school.uuid))

    assert response.status_code == 200
    assert response.data["courseCount"] == 1
    assert response.data["skippedCount"] == 0


def test_the_preview_counts_exactly_what_the_export_produces():
    """A preview that counted differently would be worse than no preview."""
    school = create_school("OSK Eksport Podglad")
    manager = _membership(school, "manager", MANAGER_WORK_PERMISSIONS)
    _closed_enrollment(school, "one")
    _closed_enrollment(school, "two")

    preview = _client(manager).get(EXPORT_URL.format(uuid=school.uuid), {"preview": "true"})
    export = _client(manager).get(EXPORT_URL.format(uuid=school.uuid))

    assert preview.data["documentCount"] == export.data["documentCount"]
    assert preview.data["courseCount"] == export.data["courseCount"]
    assert preview.data["skippedCount"] == export.data["skippedCount"]
    # The preview reports counts, not the documents themselves.
    assert "documents" not in preview.data["courses"][0]
    assert export.data["courses"][0]["documents"]


def test_the_export_does_not_widen_the_permissions_of_the_single_course_view():
    """Whoever cannot see finances does not get a settlement by exporting."""
    school = create_school("OSK Eksport Uprawnienia")
    manager = _membership(school, "manager", MANAGER_WORK_PERMISSIONS)
    instructor = _membership(school, "instructor", INSTRUCTOR_WORK_PERMISSIONS)
    _closed_enrollment(school, "shared", instructor=instructor)

    manager_keys = {
        document["key"]
        for course in _client(manager).get(EXPORT_URL.format(uuid=school.uuid)).data["courses"]
        for document in course["documents"]
    }
    instructor_response = _client(instructor).get(EXPORT_URL.format(uuid=school.uuid))
    instructor_keys = {
        document["key"]
        for course in instructor_response.data["courses"]
        for document in course["documents"]
    }

    assert "settlement" in manager_keys
    assert "settlement" not in instructor_keys


def test_an_instructor_exports_their_own_courses_and_nobody_elses():
    school = create_school("OSK Eksport Zakres")
    instructor = _membership(school, "instructor", INSTRUCTOR_WORK_PERMISSIONS)
    other = _membership(school, "other", INSTRUCTOR_WORK_PERMISSIONS)
    _closed_enrollment(school, "mine", instructor=instructor)
    _closed_enrollment(school, "theirs", instructor=other)

    response = _client(instructor).get(EXPORT_URL.format(uuid=school.uuid))

    assert response.status_code == 200
    assert response.data["courseCount"] + response.data["skippedCount"] == 1


def test_the_period_filter_is_read_and_narrows_the_selection():
    school = create_school("OSK Eksport Okres")
    manager = _membership(school, "manager", MANAGER_WORK_PERMISSIONS)
    _closed_enrollment(school, "recent", days_ago=2)
    _closed_enrollment(school, "old", days_ago=200)

    today = timezone.localdate()
    response = _client(manager).get(
        EXPORT_URL.format(uuid=school.uuid),
        {"closedFrom": (today - timedelta(days=30)).isoformat(), "closedTo": today.isoformat()},
    )

    assert response.status_code == 200
    assert response.data["courseCount"] + response.data["skippedCount"] == 1


def test_a_reversed_period_is_rejected_instead_of_returning_nothing():
    school = create_school("OSK Eksport Zakres Odwrotny")
    manager = _membership(school, "manager", MANAGER_WORK_PERMISSIONS)
    today = timezone.localdate()

    response = _client(manager).get(
        EXPORT_URL.format(uuid=school.uuid),
        {"closedFrom": today.isoformat(), "closedTo": (today - timedelta(days=5)).isoformat()},
    )

    assert response.status_code == 400


def test_the_ceiling_answers_with_the_count_instead_of_a_truncated_export():
    school = create_school("OSK Eksport Sufit")
    manager = _membership(school, "manager", MANAGER_WORK_PERMISSIONS)
    CourseEnrollment.objects.bulk_create(
        CourseEnrollment(
            user=create_user(f"bulk-many-{index}-{school.pk}@example.com"),
            school=school,
            category="B",
            course_label="Standardowy",
            status="ACTIVE",
            started_at=date(2026, 1, 10),
            closed_at=timezone.now(),
        )
        for index in range(MAX_COURSES_PER_EXPORT + 1)
    )

    response = _client(manager).get(EXPORT_URL.format(uuid=school.uuid))

    assert response.status_code == 400
    assert str(MAX_COURSES_PER_EXPORT) in str(response.data)


def test_the_file_name_carries_no_student_data_and_is_filesystem_safe():
    school = create_school("OSK Żółć & Ćma")

    name = build_export_file_name(school, closed_from=date(2026, 6, 1), closed_to=date(2026, 6, 30))

    assert name.startswith("dokumenty-")
    assert "2026-06-01" in name and "2026-06-30" in name
    assert all(character.isalnum() or character == "-" for character in name)
    assert name.isascii()


def _closed_enrollments(school, count):
    CourseEnrollment.objects.bulk_create(
        CourseEnrollment(
            user=create_user(f"bulk-download-{index}-{school.pk}@example.com"),
            school=school,
            category="B",
            course_label="Standardowy",
            status="ACTIVE",
            started_at=date(2026, 1, 10),
            closed_at=timezone.now(),
        )
        for index in range(count)
    )


def test_the_download_hands_over_the_documents_the_preview_counted():
    school = create_school("OSK Pobranie Komplet")
    manager = _membership(school, "manager", MANAGER_WORK_PERMISSIONS)
    _closed_enrollment(school, "one")
    _closed_enrollment(school, "two")

    preview = _client(manager).get(EXPORT_URL.format(uuid=school.uuid), {"preview": "true"})
    download = _client(manager).get(DOWNLOAD_URL.format(uuid=school.uuid))

    assert download.status_code == 200
    assert download.data["courseCount"] == preview.data["courseCount"] == 2
    assert download.data["documentCount"] == preview.data["documentCount"]
    assert all(course["documents"] for course in download.data["courses"])
    assert download.data["fileName"] == preview.data["fileName"]
    # Unavailable documents travel too, so the archive can say why each is missing.
    certificate = next(
        document
        for document in download.data["courses"][0]["documents"]
        if document["key"] == "completionCertificate"
    )
    assert certificate["available"] is False
    assert "nie zostało jeszcze wydane" in certificate["reason"]


def test_the_preview_names_the_download_ceiling_before_anyone_asks():
    school = create_school("OSK Pobranie Sufit Znany")
    manager = _membership(school, "manager", MANAGER_WORK_PERMISSIONS)

    response = _client(manager).get(EXPORT_URL.format(uuid=school.uuid), {"preview": "true"})

    assert response.data["maxDownloadCourses"] == MAX_COURSES_PER_DOWNLOAD


def test_above_the_download_ceiling_the_answer_says_to_narrow_the_dates():
    school = create_school("OSK Pobranie Sufit")
    manager = _membership(school, "manager", MANAGER_WORK_PERMISSIONS)
    _closed_enrollments(school, MAX_COURSES_PER_DOWNLOAD + 1)

    preview = _client(manager).get(EXPORT_URL.format(uuid=school.uuid), {"preview": "true"})
    download = _client(manager).get(DOWNLOAD_URL.format(uuid=school.uuid))

    # The preview still counts them all; only the download is capped.
    assert preview.status_code == 200
    assert download.status_code == 400
    detail = str(download.data["detail"])
    assert f"najwyżej {MAX_COURSES_PER_DOWNLOAD} kursów" in detail
    assert f"ma ich {MAX_COURSES_PER_DOWNLOAD + 1}" in detail
    assert "Zawęź zakres dat" in detail


def test_an_instructor_downloads_their_own_courses_and_nobody_elses():
    school = create_school("OSK Pobranie Zakres")
    instructor = _membership(school, "instructor", INSTRUCTOR_WORK_PERMISSIONS)
    other = _membership(school, "other", INSTRUCTOR_WORK_PERMISSIONS)
    mine = _closed_enrollment(school, "mine", instructor=instructor)
    _closed_enrollment(school, "theirs", instructor=other)

    response = _client(instructor).get(DOWNLOAD_URL.format(uuid=school.uuid))

    assert response.status_code == 200
    selected = [course["enrollmentUuid"] for course in response.data["courses"]] + [
        item["enrollmentUuid"] for item in response.data["skipped"]
    ]
    assert [str(uuid) for uuid in selected] == [str(mine.uuid)]


def test_a_member_of_another_school_downloads_nothing_from_this_one():
    school = create_school("OSK Pobranie Swoja")
    stranger_school = create_school("OSK Pobranie Obca")
    stranger = _membership(stranger_school, "stranger", MANAGER_WORK_PERMISSIONS)
    _closed_enrollment(school, "private")

    response = _client(stranger).get(DOWNLOAD_URL.format(uuid=school.uuid))
    own = _client(stranger).get(DOWNLOAD_URL.format(uuid=stranger_school.uuid))

    assert response.status_code in (403, 404)
    assert own.status_code == 200
    assert own.data["courseCount"] + own.data["skippedCount"] == 0
