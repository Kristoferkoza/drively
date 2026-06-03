"""Dashboard payload selectors for the school panel."""

from django.db.models import Avg, Count, Min, Q, Sum
from django.utils import timezone

from ..models import (
    CourseEnrollment,
    CourseEnrollmentStatus,
    CoursePayment,
    CoursePaymentStatus,
    DrivingLesson,
    DrivingLessonStatus,
    SchoolAnnouncement,
    SchoolAnnouncementVisibility,
    SchoolCourseOffer,
    SchoolReview,
    SchoolReviewStatus,
    SchoolStaffJoinRequest,
    SchoolStaffJoinRequestStatus,
    SchoolStaffMembership,
    SchoolVehicle,
    SchoolVehicleStatus,
)
from ..permissions import (
    FINANCE_VIEW_PERMISSION_KEYS,
    LESSON_VIEW_PERMISSION_KEYS,
    PRICING_VIEW_PERMISSION_KEYS,
    REVIEW_VIEW_PERMISSION_KEYS,
    STAFF_MANAGE_PERMISSION_KEYS,
    STAFF_VIEW_PERMISSION_KEYS,
    STUDENT_VIEW_PERMISSION_KEYS,
    VEHICLE_VIEW_PERMISSION_KEYS,
    has_any_work_permission,
    has_work_permission,
)
from ..serializers import (
    SchoolAnnouncementSerializer,
    SchoolReviewSerializer,
    build_weekly_availability,
    empty_weekly_availability,
)
from .availability import get_availability_slots
from .lessons import get_driving_lesson_queryset
from .pass_rate import get_school_practical_exam_pass_rate

MONTH_LABELS = [
    ("Sty", "Styczeń"),
    ("Lut", "Luty"),
    ("Mar", "Marzec"),
    ("Kwi", "Kwiecień"),
    ("Maj", "Maj"),
    ("Cze", "Czerwiec"),
    ("Lip", "Lipiec"),
    ("Sie", "Sierpień"),
    ("Wrz", "Wrzesień"),
    ("Paź", "Październik"),
    ("Lis", "Listopad"),
    ("Gru", "Grudzień"),
]


def can_view_dashboard_lessons(permissions):
    return has_any_work_permission(permissions, LESSON_VIEW_PERMISSION_KEYS)


def get_school_dashboard_lessons(membership):
    permissions = membership.permissions or {}
    if not can_view_dashboard_lessons(permissions):
        return DrivingLesson.objects.none()

    queryset = get_driving_lesson_queryset().filter(
        school=membership.school,
        status=DrivingLessonStatus.SCHEDULED,
        ends_at__gte=timezone.now(),
    )
    if has_work_permission(permissions, "canTeachLessons") and not has_any_work_permission(
        permissions,
        ("canViewLessons", "canManageLessons"),
    ):
        queryset = queryset.filter(instructor=membership)

    return queryset.order_by("starts_at", "id")[:4]


def get_school_dashboard_announcements(school):
    announcements = (
        SchoolAnnouncement.objects.filter(
            school=school,
            visibility__in=[
                SchoolAnnouncementVisibility.STAFF,
                SchoolAnnouncementVisibility.PUBLIC,
            ],
        )
        .select_related("author")
        .order_by("-pinned", "-published_at", "-created_at")[:5]
    )
    return {
        "items": SchoolAnnouncementSerializer(announcements, many=True).data,
    }


def get_school_dashboard_students(school, permissions):
    if not has_any_work_permission(permissions, STUDENT_VIEW_PERMISSION_KEYS):
        return {
            "activeStudents": 0,
            "newStudentsThisMonth": 0,
            "unassignedActiveStudents": 0,
        }

    today = timezone.localdate()
    month_start = today.replace(day=1)
    active_courses = CourseEnrollment.objects.filter(
        school=school,
        status=CourseEnrollmentStatus.ACTIVE,
    )
    return {
        "activeStudents": active_courses.count(),
        "newStudentsThisMonth": active_courses.filter(
            started_at__gte=month_start,
        ).count(),
        "unassignedActiveStudents": active_courses.filter(
            instructor_name="",
        ).count(),
    }


def get_school_dashboard_staff(school, permissions):
    if not has_any_work_permission(permissions, STAFF_VIEW_PERMISSION_KEYS):
        return {
            "totalCount": 0,
            "presentCount": 0,
            "absentCount": 0,
            "pendingCount": 0,
        }

    memberships = SchoolStaffMembership.objects.filter(school=school)
    can_manage_staff = has_any_work_permission(
        permissions,
        STAFF_MANAGE_PERMISSION_KEYS,
    )
    return {
        "totalCount": memberships.count(),
        "presentCount": memberships.filter(is_active=True).count(),
        "absentCount": memberships.filter(is_active=False).count(),
        "pendingCount": (
            SchoolStaffJoinRequest.objects.filter(
                school=school,
                status=SchoolStaffJoinRequestStatus.PENDING,
            ).count()
            if can_manage_staff
            else 0
        ),
    }


def get_school_dashboard_vehicles(school, permissions):
    if not has_any_work_permission(permissions, VEHICLE_VIEW_PERMISSION_KEYS):
        return {
            "allCount": 0,
            "availableCount": 0,
            "inServiceCount": 0,
            "retiredCount": 0,
        }

    vehicles = SchoolVehicle.objects.filter(school=school)
    return {
        "allCount": vehicles.count(),
        "availableCount": vehicles.filter(status=SchoolVehicleStatus.ACTIVE).count(),
        "inServiceCount": vehicles.filter(status=SchoolVehicleStatus.SERVICE).count(),
        "retiredCount": vehicles.filter(status=SchoolVehicleStatus.RETIRED).count(),
    }


def get_school_dashboard_finances(school, permissions):
    if not has_any_work_permission(permissions, FINANCE_VIEW_PERMISSION_KEYS):
        return [
            {"month": month, "fullMonth": full_month, "revenue": 0}
            for month, full_month in MONTH_LABELS
        ]

    year = timezone.localdate().year
    rows = (
        CoursePayment.objects.filter(
            Q(enrollment__school=school) | Q(course_offer__school=school),
            status=CoursePaymentStatus.SUCCEEDED,
            paid_at__year=year,
        )
        .values("paid_at__month")
        .annotate(revenue=Sum("amount"))
    )
    revenue_by_month = {item["paid_at__month"]: item["revenue"] or 0 for item in rows}
    return [
        {
            "month": month,
            "fullMonth": full_month,
            "revenue": revenue_by_month.get(index, 0),
        }
        for index, (month, full_month) in enumerate(MONTH_LABELS, start=1)
    ]


def get_school_dashboard_pricing(school, permissions):
    if not has_any_work_permission(permissions, PRICING_VIEW_PERMISSION_KEYS):
        return {
            "totalOffersCount": 0,
            "activeOffersCount": 0,
            "activeCategoriesCount": 0,
            "acceptingEnrollmentsCount": 0,
            "lowestPrice": None,
        }

    offers = SchoolCourseOffer.objects.filter(school=school)
    active_offers = offers.filter(is_active=True, category__is_active=True)

    return {
        "totalOffersCount": offers.count(),
        "activeOffersCount": active_offers.count(),
        "activeCategoriesCount": active_offers.values("category_id").distinct().count(),
        "acceptingEnrollmentsCount": active_offers.filter(
            accepts_enrollments=True,
        ).count(),
        "lowestPrice": active_offers.aggregate(lowest=Min("base_price"))["lowest"],
    }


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
        "latestReviews": SchoolReviewSerializer(reviews[:3], many=True).data,
    }


def build_school_dashboard_payload(membership):
    school = membership.school
    permissions = membership.permissions or {}
    return {
        "upcomingLessons": list(get_school_dashboard_lessons(membership)),
        "announcements": get_school_dashboard_announcements(school),
        "students": get_school_dashboard_students(school, permissions),
        "staff": get_school_dashboard_staff(school, permissions),
        "vehicles": get_school_dashboard_vehicles(school, permissions),
        "finances": get_school_dashboard_finances(school, permissions),
        "reviews": get_school_dashboard_reviews(school, permissions),
        "pricing": get_school_dashboard_pricing(school, permissions),
        "myAvailability": (
            build_weekly_availability(list(get_availability_slots(school, membership)))
            if has_work_permission(permissions, "canTeachLessons")
            else empty_weekly_availability()
        ),
        "schoolAvailability": build_weekly_availability(
            list(get_availability_slots(school, None))
        ),
    }
