"""L26-DOC-06, the end-of-course document package.

One place to see what the school hands over and what is still missing. The
package generates nothing new; it decides, per document, whether it may be
included and whether the reader may see it at all.
"""

from datetime import date

import pytest
from django.utils import timezone

from apps.schools.models import (
    CandidateProfile,
    CandidateProfileStatus,
    CourseInstallment,
    CourseRequirementStatus,
)
from apps.schools.permissions import (
    INSTRUCTOR_WORK_PERMISSIONS,
    MANAGER_WORK_PERMISSIONS,
)
from apps.schools.services.completion_package import _pkk_returned_at
from tests.helpers.api import authenticated_client
from tests.helpers.schools import (
    create_enrollment,
    create_membership,
    create_school,
    create_user,
)

pytestmark = pytest.mark.django_db

PACKAGE_URL = "/api/v1/schools/memberships/{uuid}/students/{enrollment}/completion-package/"


def _client(school, slug, permissions):
    membership = create_membership(
        create_user(f"package-{slug}-{school.pk}@example.com"),
        school,
        permissions,
        categories=["B"],
    )
    client = authenticated_client(membership.user)
    return client, membership


def _enrollment(school, slug="a", **extra):
    return create_enrollment(
        user=create_user(f"package-student-{slug}-{school.pk}@example.com"),
        school=school,
        category="B",
        course_label="Standardowy",
        status="ACTIVE",
        started_at=date(2026, 1, 10),
        **extra,
    )


def _keys(response):
    return [item["key"] for item in response.data["documents"]]


def test_the_package_lists_what_is_ready_and_why_the_rest_is_not():
    school = create_school("OSK Pakiet")
    client, _ = _client(school, "manager", MANAGER_WORK_PERMISSIONS)
    enrollment = _enrollment(school)

    response = client.get(PACKAGE_URL.format(uuid=school.uuid, enrollment=enrollment.uuid))

    assert response.status_code == 200
    certificate = next(
        item for item in response.data["documents"] if item["key"] == "completionCertificate"
    )
    assert certificate["available"] is False
    # "Not yet earned" is a different answer from "nothing here".
    assert "nie zostało jeszcze wydane" in certificate["reason"]


def test_the_package_reports_the_closing_date_of_the_course():
    school = create_school("OSK Pakiet Zamkniety")
    client, _ = _client(school, "manager", MANAGER_WORK_PERMISSIONS)
    closed_at = timezone.now()
    enrollment = _enrollment(school, "closed", closed_at=closed_at)

    response = client.get(PACKAGE_URL.format(uuid=school.uuid, enrollment=enrollment.uuid))

    assert response.data["isClosed"] is True
    assert response.data["closedAt"] is not None


def test_money_stays_out_of_the_package_for_whoever_cannot_see_finances():
    """The spec is explicit: lesson-record access is not financial access."""
    school = create_school("OSK Pakiet Finanse")
    enrollment = _enrollment(school, "money")
    CourseInstallment.objects.create(enrollment=enrollment, amount=1000, due_on=date(2026, 3, 1))

    manager_client, _ = _client(school, "manager", MANAGER_WORK_PERMISSIONS)
    instructor_client, _ = _client(school, "instructor", INSTRUCTOR_WORK_PERMISSIONS)

    manager = manager_client.get(PACKAGE_URL.format(uuid=school.uuid, enrollment=enrollment.uuid))
    instructor = instructor_client.get(
        PACKAGE_URL.format(uuid=school.uuid, enrollment=enrollment.uuid)
    )

    assert "settlement" in _keys(manager)
    if instructor.status_code == 200:
        assert "settlement" not in _keys(instructor)


def test_the_package_counts_what_is_ready():
    school = create_school("OSK Pakiet Licznik")
    client, _ = _client(school, "manager", MANAGER_WORK_PERMISSIONS)
    enrollment = _enrollment(school, "count")

    response = client.get(PACKAGE_URL.format(uuid=school.uuid, enrollment=enrollment.uuid))

    ready = sum(1 for item in response.data["documents"] if item["available"])
    assert response.data["readyCount"] == ready
    assert response.data["totalCount"] == len(response.data["documents"])


def test_the_package_remembers_the_pkk_has_to_go_back():
    """L26-FRM-02: the profile is a physical thing the office returns."""
    school = create_school("OSK Pakiet PKK")
    client, _ = _client(school, "manager", MANAGER_WORK_PERMISSIONS)
    enrollment = _enrollment(school, "pkk")
    CourseRequirementStatus.objects.create(enrollment=enrollment)

    response = client.get(PACKAGE_URL.format(uuid=school.uuid, enrollment=enrollment.uuid))

    entry = next(item for item in response.data["documents"] if item["key"] == "pkkReturn")
    assert entry["available"] is False
    assert "nie zostal jeszcze zwrocony" in entry["reason"].replace("ł", "l").replace("ó", "o")


def test_a_returned_pkk_is_marked_done():
    school = create_school("OSK Pakiet PKK Zwrocony")
    client, _ = _client(school, "manager", MANAGER_WORK_PERMISSIONS)
    enrollment = _enrollment(school, "pkk-done")
    profile = CandidateProfile.objects.create(
        user=enrollment.user,
        category=enrollment.category,
        pkk_number="PKK-ZWROT",
        status=CandidateProfileStatus.AVAILABLE,
        released_at=timezone.now(),
    )
    CourseRequirementStatus.objects.create(enrollment=enrollment, candidate_profile=profile)

    response = client.get(PACKAGE_URL.format(uuid=school.uuid, enrollment=enrollment.uuid))

    entry = next(item for item in response.data["documents"] if item["key"] == "pkkReturn")
    assert entry["available"] is True


def test_a_pkk_out_of_the_readers_rls_scope_reads_as_not_yet_returned():
    """QA-DESIGN-022: 1 of 97 courses 500'd the whole package for this reason."""

    class OutOfScopeRequirements:
        candidate_profile_id = 4321

        @property
        def candidate_profile(self):
            raise CandidateProfile.DoesNotExist

    class Enrollment:
        requirement_status = OutOfScopeRequirements()

    assert _pkk_returned_at(Enrollment()) is None


def test_a_course_of_another_school_has_no_package():
    """The archive download reads this first, so a foreign course has to end here."""
    school = create_school("OSK Pakiet Własna")
    other = create_school("OSK Pakiet Obca")
    foreign = _enrollment(other, "foreign")
    client, _ = _client(school, "manager", MANAGER_WORK_PERMISSIONS)

    through_own_school = client.get(PACKAGE_URL.format(uuid=school.uuid, enrollment=foreign.uuid))
    through_its_school = client.get(PACKAGE_URL.format(uuid=other.uuid, enrollment=foreign.uuid))

    assert through_own_school.status_code in (403, 404)
    assert through_its_school.status_code in (403, 404)
