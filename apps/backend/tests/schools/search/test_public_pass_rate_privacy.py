"""L26-SEC-12: a published pass rate is a statistic about a school, or nothing.

At one attempt it stops being one. "0% from 1 attempt" on a school's public page
says that the single learner who took the state exam failed it, and the same page
lists the school, the city and often the instructor. The number of attempts leaks
the same fact on its own, so below the threshold neither is published.

The school's own panel is untouched: that is their result and their learners.
What is withheld here is publication to a stranger.
"""

import pytest
from rest_framework.test import APIClient

from apps.licensing.models import LicenseCategory
from apps.schools.models import DrivingSchool, SchoolCourseOffer
from apps.schools.selectors.pass_rate import PUBLIC_PASS_RATE_MIN_SAMPLE
from tests.helpers.school_search import create_practical_exam_results

pytestmark = pytest.mark.django_db

SEARCH = "/api/v1/schools/search/?city=warszawa"


@pytest.fixture()
def school():
    school = DrivingSchool.objects.create(
        name="OSK Progowa",
        city="Warszawa",
        email="progowa@example.com",
        latitude=52.2297,
        longitude=21.0122,
    )
    # A school without an offer does not appear in the results at all, and this
    # test is about what appears next to it.
    SchoolCourseOffer.objects.create(
        school=school,
        category=LicenseCategory.objects.get(code="B"),
        base_price=4000,
    )
    return school


def search_item(school):
    response = APIClient().get(SEARCH)
    assert response.status_code == 200
    return next(item for item in response.data["items"] if item["uuid"] == str(school.uuid))


def detail(school):
    response = APIClient().get(f"/api/v1/schools/public/{school.uuid}/")
    assert response.status_code == 200
    return response.data


def test_a_single_result_publishes_neither_the_rate_nor_the_sample(school):
    create_practical_exam_results(school, passed=0, failed=1)

    item = search_item(school)

    assert item["passRate"] is None
    assert item["passRateSampleSize"] is None
    assert detail(school)["passRate"] is None


def test_one_attempt_below_the_threshold_is_still_withheld(school):
    create_practical_exam_results(school, passed=PUBLIC_PASS_RATE_MIN_SAMPLE - 1, failed=0)

    item = search_item(school)

    assert item["passRate"] is None
    assert item["passRateSampleSize"] is None


def test_at_the_threshold_the_school_is_comparable_again(school):
    create_practical_exam_results(school, passed=4, failed=1)

    item = search_item(school)

    assert item["passRateSampleSize"] == PUBLIC_PASS_RATE_MIN_SAMPLE
    assert item["passRate"] == 80
    assert detail(school)["passRate"] == 80


def test_a_school_with_no_results_publishes_nothing_either(school):
    item = search_item(school)

    assert item["passRate"] is None
    assert item["passRateSampleSize"] is None


def test_the_min_pass_rate_filter_cannot_leak_a_withheld_rate(school):
    """QA-DATA-001: filtering on the raw rate let a stranger read the withheld
    percentage back by bisecting minPassRate across the true value."""
    create_practical_exam_results(school, passed=2, failed=1)  # 67%, below threshold

    response = APIClient().get("/api/v1/schools/search/?city=warszawa&minPassRate=67")

    assert response.status_code == 200
    assert response.data["items"] == []
    # The original finding bisected the hidden rate through this exact field.
    assert response.data["totalCount"] == 0


def test_sorting_by_pass_rate_cannot_leak_a_withheld_rate():
    """QA-DATA-001: ranking on the raw rate let a withheld 100% (from a sample
    too small to publish) outrank a school with a real, published rate."""
    below_threshold = DrivingSchool.objects.create(
        name="OSK Pod Progiem",
        city="Warszawa",
        email="pod-progiem@example.com",
        latitude=52.2297,
        longitude=21.0122,
    )
    SchoolCourseOffer.objects.create(
        school=below_threshold,
        category=LicenseCategory.objects.get(code="B"),
        base_price=4000,
    )
    create_practical_exam_results(below_threshold, passed=2, failed=0)  # 100%, hidden

    published = DrivingSchool.objects.create(
        name="OSK Nad Progiem",
        city="Warszawa",
        email="nad-progiem@example.com",
        latitude=52.2297,
        longitude=21.0122,
    )
    SchoolCourseOffer.objects.create(
        school=published,
        category=LicenseCategory.objects.get(code="B"),
        base_price=4000,
    )
    create_practical_exam_results(published, passed=4, failed=1)  # 80%, published

    response = APIClient().get("/api/v1/schools/search/?city=warszawa&sort=pass_rate")

    assert response.status_code == 200
    names = [item["name"] for item in response.data["items"]]
    assert names.index("OSK Nad Progiem") < names.index("OSK Pod Progiem")
