"""How the school's reviews are moving (L26-AN-10 slice 6/8, AN-012).

Two things carry most of the assertions.

**The average must match the one the reviews page already shows**, i.e. public
reviews only. A trend computed over a wider set would drift from a number a
click away, and nobody would be able to tell which of the two is wrong.

**The sample travels with the average.** A month with two reviews and a month
with sixty produce the same kind of number, so every point is checked for
carrying its own count.
"""

from datetime import date

import pytest
from django.utils import timezone

from apps.schools.models import (
    SchoolReview,
    SchoolReviewStatus,
)
from apps.schools.permissions import OWNER_WORK_PERMISSIONS
from apps.schools.selectors.review_quality import build_review_quality
from tests.helpers.api import authenticated_client
from tests.helpers.schools import (
    create_membership,
    create_school,
    create_user,
    get_category,
)

pytestmark = pytest.mark.django_db

TODAY = date(2026, 8, 4)
_counter = {"n": 0}


def _review(
    school,
    *,
    rating=5,
    when=TODAY,
    status=SchoolReviewStatus.PUBLIC,
    comment="",
    category="B",
):
    _counter["n"] += 1
    return SchoolReview.objects.create(
        school=school,
        author=create_user(f"rq-{_counter['n']}@example.com"),
        author_name=f"Autor {_counter['n']}",
        category=get_category(category),
        rating=rating,
        date=when,
        comment=comment,
        status=status,
    )


@pytest.fixture()
def school():
    return create_school("OSK Opinie")


def test_the_trend_uses_public_reviews_only(school):
    """The reviews page averages public reviews; two definitions would disagree."""
    _review(school, rating=5, when=date(2026, 7, 10))
    _review(school, rating=1, when=date(2026, 7, 11), status=SchoolReviewStatus.PENDING)
    _review(school, rating=1, when=date(2026, 7, 12), status=SchoolReviewStatus.HIDDEN)

    trend = build_review_quality(school, today=TODAY)["trend"]

    assert len(trend) == 1
    assert trend[0]["month"] == "2026-07"
    assert trend[0]["averageRating"] == 5.0
    assert trend[0]["reviewCount"] == 1


def test_every_trend_point_carries_its_own_sample_size(school):
    _review(school, rating=4, when=date(2026, 6, 5))
    _review(school, rating=2, when=date(2026, 7, 5))
    _review(school, rating=4, when=date(2026, 7, 6))

    trend = build_review_quality(school, today=TODAY)["trend"]

    assert [(point["month"], point["reviewCount"]) for point in trend] == [
        ("2026-06", 1),
        ("2026-07", 2),
    ]
    assert trend[1]["averageRating"] == 3.0


def test_new_reviews_count_every_status_unlike_the_trend(school):
    """How many arrived is a different question from how they scored."""
    _review(school, when=date(2026, 7, 10))
    _review(school, when=date(2026, 7, 11), status=SchoolReviewStatus.PENDING)

    payload = build_review_quality(school, today=TODAY)

    assert payload["newReviews"] == [{"month": "2026-07", "reviewCount": 2}]
    assert payload["trend"][0]["reviewCount"] == 1


def test_reviews_older_than_the_window_leave_the_trend(school):
    _review(school, rating=5, when=date(2024, 1, 5))
    _review(school, rating=3, when=date(2026, 7, 5))

    payload = build_review_quality(school, today=TODAY)

    assert [point["month"] for point in payload["trend"]] == ["2026-07"]
    # The lifetime totals are not windowed: the old review is still a review.
    assert payload["reviewCount"] == 2


def test_the_comment_share_counts_comments_without_reading_them(school):
    """AN-012 rules out sentiment analysis; this only asks whether text exists."""
    _review(school, comment="Bardzo dobry instruktor")
    _review(school, comment="")
    _review(school, comment="")
    _review(school, comment="Polecam")

    payload = build_review_quality(school, today=TODAY)

    assert payload["withCommentCount"] == 2
    assert payload["commentShare"] == 50


def test_a_school_with_no_reviews_has_no_comment_share(school):
    """None rather than zero: 0% would read as 'nobody writes anything'."""
    payload = build_review_quality(school, today=TODAY)

    assert payload["reviewCount"] == 0
    assert payload["commentShare"] is None
    assert payload["trend"] == []
    assert payload["byCategory"] == []


def test_categories_are_rated_not_only_counted(school):
    """The reviews page counts reviews per category; the comparison needs scores."""
    _review(school, rating=5, category="B")
    _review(school, rating=3, category="B")
    _review(school, rating=2, category="A")

    by_category = build_review_quality(school, today=TODAY)["byCategory"]

    assert [row["category"] for row in by_category] == ["B", "A"]
    assert by_category[0]["averageRating"] == 4.0
    assert by_category[0]["reviewCount"] == 2
    assert by_category[1]["averageRating"] == 2.0


def test_a_hidden_review_does_not_drag_a_category_average_down(school):
    _review(school, rating=5, category="B")
    _review(school, rating=1, category="B", status=SchoolReviewStatus.HIDDEN)

    by_category = build_review_quality(school, today=TODAY)["byCategory"]

    assert by_category[0]["averageRating"] == 5.0
    assert by_category[0]["reviewCount"] == 1


def test_the_two_questions_the_product_cannot_answer_are_named(school):
    """Omitting them would imply every question AN-012 asked was answered."""
    unmeasurable = build_review_quality(school, today=TODAY)["unmeasurable"]

    assert [item["metric"] for item in unmeasurable] == [
        "NEGATIVE_REVIEW_HANDLING_TIME",
        "PROBLEM_CATEGORIES",
    ]
    assert all(item["reason"] for item in unmeasurable)


def test_one_school_never_reads_another_schools_reviews(school):
    other = create_school("OSK Obok")
    _review(other, rating=1)

    payload = build_review_quality(school, today=TODAY)

    assert payload["reviewCount"] == 0
    assert build_review_quality(other, today=TODAY)["reviewCount"] == 1


def test_the_endpoint_answers_for_a_reader_of_reviews(school):
    owner = create_user("rq-owner@example.com")
    create_membership(
        owner,
        school,
        OWNER_WORK_PERMISSIONS,
        categories=["B"],
    )
    # Dated today rather than on the fixed TODAY: the endpoint counts its
    # window back from the real clock, and a review pinned to one day leaves
    # that window when the calendar moves on (DEBT-03).
    _review(school, rating=4, comment="Dobrze", when=timezone.localdate())
    client = authenticated_client(owner)

    response = client.get(f"/api/v1/schools/memberships/{school.uuid}/analytics/review-quality/")

    assert response.status_code == 200
    body = response.json()
    assert body["commentShare"] == 100
    assert len(body["unmeasurable"]) == 2


def test_the_endpoint_is_closed_to_somebody_from_another_school(school):
    outsider = create_user("rq-outsider@example.com")
    create_membership(
        outsider,
        create_school("OSK Cudza"),
        OWNER_WORK_PERMISSIONS,
        categories=["B"],
    )
    client = authenticated_client(outsider)

    response = client.get(f"/api/v1/schools/memberships/{school.uuid}/analytics/review-quality/")

    assert response.status_code in (403, 404)
