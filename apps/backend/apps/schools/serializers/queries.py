"""What each list may be asked through the query string, one serializer per view.

A view reads its filters here and nowhere else; the lenient normalisation a
filter has always done (upper-casing a status, ignoring an unknown sort) stays
in the selector, which now receives the validated mapping instead of the request.
"""

from rest_framework import serializers

from apps.common.query_serializers import (
    ClampedIntegerField,
    FlagField,
    LenientDateField,
    OptionalDateField,
    OptionalUUIDField,
    PagedQuerySerializer,
    TextField,
)

from ..models.choices import OperationsInboxBucket
from ..selectors import (
    capacity_planning,
    documentation_report,
    fleet_report,
    funnel_report,
    service_sla,
    training_funnel,
)

BRANCH_UUID_ERRORS = {"invalid": "Podaj poprawny identyfikator oddziału."}


class FunnelWindowQuerySerializer(serializers.Serializer):
    dni = ClampedIntegerField(
        default=funnel_report.DEFAULT_WINDOW_DAYS, minimum=1, maximum=funnel_report.MAX_WINDOW_DAYS
    )


class TrainingFunnelWindowQuerySerializer(serializers.Serializer):
    dni = ClampedIntegerField(
        default=training_funnel.DEFAULT_WINDOW_DAYS,
        minimum=1,
        maximum=training_funnel.MAX_WINDOW_DAYS,
    )


class SlaWindowQuerySerializer(serializers.Serializer):
    dni = ClampedIntegerField(
        default=service_sla.DEFAULT_WINDOW_DAYS, minimum=1, maximum=service_sla.MAX_WINDOW_DAYS
    )


class FleetWindowQuerySerializer(serializers.Serializer):
    dni = ClampedIntegerField(
        default=fleet_report.DEFAULT_WINDOW_DAYS, minimum=1, maximum=fleet_report.MAX_WINDOW_DAYS
    )


class DocumentationWindowQuerySerializer(serializers.Serializer):
    dni = ClampedIntegerField(
        default=documentation_report.DEFAULT_WINDOW_DAYS,
        minimum=1,
        maximum=documentation_report.MAX_WINDOW_DAYS,
    )


class CapacityHorizonQuerySerializer(serializers.Serializer):
    tygodnie = ClampedIntegerField(
        default=capacity_planning.DEFAULT_HORIZON_WEEKS,
        minimum=capacity_planning.MIN_HORIZON_WEEKS,
        maximum=capacity_planning.MAX_HORIZON_WEEKS,
    )


class YearQuerySerializer(serializers.Serializer):
    """``rok`` when it is a year, the caller's fallback otherwise."""

    rok = ClampedIntegerField(default=None, minimum=1)


class OfficeTaskListQuerySerializer(serializers.Serializer):
    zrobione = FlagField()


class StudentLeadListQuerySerializer(serializers.Serializer):
    zamkniete = FlagField()


class OperationsInboxQuerySerializer(PagedQuerySerializer):
    """A rejected filter value is a 400 rather than a silently ignored parameter."""

    bucket = TextField()
    urgent = TextField()

    def validate_bucket(self, value):
        if not value:
            return None
        bucket = value.upper()
        if bucket not in OperationsInboxBucket.values:
            raise serializers.ValidationError("Nieprawidłowy kubełek czasu.")
        return bucket

    def validate_urgent(self, value):
        if value is None:
            return False
        normalized = value.lower()
        if normalized in {"true", "1"}:
            return True
        if normalized in {"false", "0", ""}:
            return False
        raise serializers.ValidationError("Nieprawidłowa wartość filtra pilności.")


class CourseExamListQuerySerializer(PagedQuerySerializer):
    limit = ClampedIntegerField(default=20, maximum=100)
    search = TextField()
    category = TextField()
    examKind = TextField()
    status = TextField()
    examType = TextField()
    scheduledFrom = LenientDateField()
    scheduledTo = LenientDateField()
    sortBy = TextField()


class PracticalExamAttemptListQuerySerializer(PagedQuerySerializer):
    limit = ClampedIntegerField(default=20, maximum=100)


class StudentListQuerySerializer(PagedQuerySerializer):
    search = TextField()
    category = TextField()
    status = TextField()
    instructor = TextField()
    paymentStatus = TextField()
    progress = TextField()
    stage = TextField()
    receivables = TextField()
    sortBy = TextField()


class ContentReportAdminListQuerySerializer(serializers.Serializer):
    status = TextField()
    # Unbounded otherwise: nothing stops an ordinary user from filing enough
    # reports to make the moderator's only queue view slow to render.
    limit = ClampedIntegerField(default=100, maximum=300)


class InstructorSettlementsQuerySerializer(serializers.Serializer):
    dateFrom = LenientDateField()
    dateTo = LenientDateField()


class OutstandingDocumentationQuerySerializer(PagedQuerySerializer):
    instructor = OptionalUUIDField(
        error_messages={"invalid": "Nieprawidłowy identyfikator instruktora."}
    )
    due_level = TextField()


class LessonLimitQuerySerializer(serializers.Serializer):
    limit = ClampedIntegerField(default=10, maximum=100)


class LessonOptionsQuerySerializer(serializers.Serializer):
    category = TextField()


class SchoolLessonListQuerySerializer(PagedQuerySerializer):
    status = serializers.ListField(child=serializers.CharField(allow_blank=True), required=False)
    search = TextField()
    category = TextField()
    enrollmentUuid = TextField()
    courseUuid = TextField()
    course = TextField()
    drivingHourBalanceUuid = TextField()
    balanceUuid = TextField()
    balance = TextField()
    vehicleUuid = OptionalUUIDField(
        error_messages={"invalid": "Podaj poprawny identyfikator pojazdu."}
    )
    vehicle = OptionalUUIDField(error_messages={"invalid": "Podaj poprawny identyfikator pojazdu."})
    term = TextField()
    scope = TextField()
    branch = OptionalUUIDField(error_messages=BRANCH_UUID_ERRORS)


class ReviewListQuerySerializer(PagedQuerySerializer):
    search = TextField()
    status = TextField()
    rating = TextField()
    category = TextField()
    sortBy = TextField()


class StaffListQuerySerializer(PagedQuerySerializer):
    branch = OptionalUUIDField(error_messages=BRANCH_UUID_ERRORS)
    search = TextField()
    scope = TextField()
    status = TextField()
    access = TextField()
    sortBy = TextField()


class StaffWorkloadQuerySerializer(serializers.Serializer):
    weekStart = LenientDateField()


class ServiceOrderListQuerySerializer(PagedQuerySerializer):
    limit = ClampedIntegerField(default=50, minimum=1, maximum=100)
    status = TextField()
    fulfillmentStatus = TextField()
    serviceType = TextField()
    fulfillmentType = TextField()
    q = TextField()


class CourseDocumentListQuerySerializer(PagedQuerySerializer):
    limit = ClampedIntegerField(default=20, maximum=100)
    search = TextField()
    category = TextField()
    type = TextField()
    status = TextField()


class VehicleListQuerySerializer(serializers.Serializer):
    search = TextField()
    category = TextField()
    status = TextField()
    branch = OptionalUUIDField(error_messages=BRANCH_UUID_ERRORS)


class FinanceListQuerySerializer(PagedQuerySerializer):
    search = TextField()
    category = TextField()
    status = TextField()
    dateFrom = OptionalDateField(error_messages={"invalid": "Data musi mieć format YYYY-MM-DD."})
    dateTo = OptionalDateField(error_messages={"invalid": "Data musi mieć format YYYY-MM-DD."})


class CalendarInstructorPreferencesQuerySerializer(serializers.Serializer):
    instructorUuid = TextField()


class PublicSchoolSearchQuerySerializer(PagedQuerySerializer):
    category = TextField()
    query = TextField()
    q = TextField()
    city = TextField()
    citySlug = TextField()
    sort = TextField()
    latitude = TextField()
    longitude = TextField()
    radiusKm = TextField()
    minPrice = TextField()
    maxPrice = TextField()
    installmentsAvailable = TextField()
    minPracticeHours = TextField()
    availableNow = TextField()
    courseMode = TextField()
    trybTeorii = TextField()
    startDo = LenientDateField()
    minRating = TextField()
    minPassRate = TextField()
    verifiedOnly = TextField()
    weekend = TextField()


class PublicReviewListQuerySerializer(PagedQuerySerializer):
    search = TextField()
    rating = TextField()
    category = TextField()
    sortBy = TextField()
