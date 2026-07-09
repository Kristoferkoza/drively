"""Review-related dashboard selectors."""

from django.db.models import Avg, Count, Q

from ...models import SchoolReview, SchoolReviewStatus
from ...permissions import REVIEW_VIEW_PERMISSION_KEYS, has_any_work_permission
from ...presenters.reviews import build_school_review_items
from ..pass_rate import get_school_practical_exam_pass_rate


def empty_school_dashboard_reviews():
    return {
        "averageRating": 0,
        "passRate": 0,
        "allCount": 0,
        "publicCount": 0,
        "pendingCount": 0,
        "hiddenCount": 0,
        "latestReviews": [],
    }


def get_school_dashboard_reviews(school, permissions):
    if not has_any_work_permission(permissions, REVIEW_VIEW_PERMISSION_KEYS):
        return empty_school_dashboard_reviews()

    reviews = (
        SchoolReview.objects.filter(school=school)
        .select_related("author", "category")
        .order_by("-date", "-id")
    )
    public_reviews = reviews.filter(status=SchoolReviewStatus.PUBLIC)
    average = public_reviews.aggregate(average=Avg("rating"))["average"] or 0
    counts = reviews.aggregate(
        all_count=Count("id"),
        public_count=Count(
            "id",
            filter=Q(status=SchoolReviewStatus.PUBLIC),
        ),
        pending_count=Count(
            "id",
            filter=Q(status=SchoolReviewStatus.PENDING),
        ),
        hidden_count=Count(
            "id",
            filter=Q(status=SchoolReviewStatus.HIDDEN),
        ),
    )

    return {
        "averageRating": round(float(average), 2),
        "passRate": get_school_practical_exam_pass_rate(school),
        "allCount": counts["all_count"],
        "publicCount": counts["public_count"],
        "pendingCount": counts["pending_count"],
        "hiddenCount": counts["hidden_count"],
        "latestReviews": build_school_review_items(reviews[:3]),
    }
