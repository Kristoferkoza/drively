"""What each list may be asked through the query string, one serializer per view; the
lenient normalisation stays in the selector, which receives the validated mapping.
"""

from rest_framework import serializers

from apps.common.date_fields import BoundedDateField
from apps.common.query_serializers import (
    ClampedIntegerField,
    FlagField,
    LenientDateField,
    OptionalDateField,
    OptionalUUIDField,
    PagedQuerySerializer,
    TextField,
)

from ..models import OperationsInboxBucket, OperationsInboxEventType

BRANCH_UUID_ERRORS = {"invalid": "Podaj poprawny identyfikator oddziału."}


class _OptionalBoundedDateField(OptionalDateField, BoundedDateField):
    # Empty is no filter; a date past 2100 is a 400 rather than an overflow a day later.
    pass


class AuthorityParticipantsQuerySerializer(serializers.Serializer):
    """``intakeFrom`` to ``intakeTo`` are the days an intake started; without them the list covers every active course."""

    intakeFrom = _OptionalBoundedDateField(
        error_messages={"invalid": "Data musi mieć format YYYY-MM-DD."}
    )
    intakeTo = _OptionalBoundedDateField(
        error_messages={"invalid": "Data musi mieć format YYYY-MM-DD."}
    )

    def validate(self, attrs):
        intake_from, intake_to = attrs.get("intakeFrom"), attrs.get("intakeTo")
        if intake_to is not None and intake_from is None:
            raise serializers.ValidationError(
                {"intakeFrom": "Podaj początek naboru."}, code="intake_end_without_start"
            )
        if intake_to is not None and intake_to < intake_from:
            raise serializers.ValidationError(
                {"intakeTo": "Koniec naboru nie może być wcześniej niż jego początek."},
                code="intake_end_before_start",
            )
        return attrs


class YearQuerySerializer(serializers.Serializer):
    """``year`` when it is a year, the caller's fallback otherwise."""

    # The ceiling keeps the annual report's deadline, 31 January of the next year, a valid date.
    year = ClampedIntegerField(default=None, minimum=1, maximum=9998)


class OfficeTaskListQuerySerializer(serializers.Serializer):
    includeDone = FlagField()


class StudentLeadListQuerySerializer(serializers.Serializer):
    includeClosed = FlagField()


class OperationsInboxQuerySerializer(PagedQuerySerializer):
    """A rejected filter value is a 400 rather than a silently ignored parameter."""

    bucket = TextField()
    eventType = TextField()
    urgent = TextField()

    def validate_bucket(self, value):
        if not value:
            return None
        bucket = value.upper()
        if bucket not in OperationsInboxBucket.values:
            raise serializers.ValidationError("Nieprawidłowy kubełek czasu.", code="invalid_bucket")
        return bucket

    def validate_eventType(self, value):
        if not value:
            return None
        event_type = value.upper()
        if event_type not in OperationsInboxEventType.values:
            raise serializers.ValidationError(
                "Nieprawidłowy rodzaj sprawy.", code="invalid_event_type"
            )
        return event_type

    def validate_urgent(self, value):
        if value is None:
            return False
        normalized = value.lower()
        if normalized in {"true", "1"}:
            return True
        if normalized in {"false", "0", ""}:
            return False
        raise serializers.ValidationError(
            "Nieprawidłowa wartość filtra pilności.", code="invalid_urgent_filter"
        )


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
    dueLevel = TextField()


class LessonLimitQuerySerializer(serializers.Serializer):
    limit = ClampedIntegerField(default=10, maximum=100)


class LessonOptionsQuerySerializer(serializers.Serializer):
    category = TextField()


class SchoolLessonListQuerySerializer(PagedQuerySerializer):
    status = serializers.ListField(child=serializers.CharField(allow_blank=True), required=False)
    search = TextField()
    category = TextField()
    enrollmentUuid = OptionalUUIDField(
        error_messages={"invalid": "Podaj poprawny identyfikator kursu."}
    )
    drivingHourBalanceUuid = OptionalUUIDField(
        error_messages={"invalid": "Podaj poprawny identyfikator pakietu godzin."}
    )
    vehicleUuid = OptionalUUIDField(
        error_messages={"invalid": "Podaj poprawny identyfikator pojazdu."}
    )
    instructorUuid = OptionalUUIDField(
        error_messages={"invalid": "Podaj poprawny identyfikator instruktora."}
    )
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
    sortBy = TextField()


class ServiceOrderListQuerySerializer(PagedQuerySerializer):
    limit = ClampedIntegerField(default=50, minimum=1, maximum=100)
    status = TextField()
    fulfillmentStatus = TextField()
    serviceType = TextField()
    fulfillmentType = TextField()
    q = TextField()
    sortBy = TextField()
    # The purchase date, the payment's or the order's own when it was never paid.
    dateFrom = OptionalDateField(error_messages={"invalid": "Data musi mieć format YYYY-MM-DD."})
    dateTo = OptionalDateField(error_messages={"invalid": "Data musi mieć format YYYY-MM-DD."})


class CourseDocumentListQuerySerializer(PagedQuerySerializer):
    limit = ClampedIntegerField(default=20, maximum=100)
    search = TextField()
    category = TextField()
    type = TextField()
    status = TextField()
    # MISSING, DELIVERED, NEEDS_CORRECTION or ACCEPTED: the four states the tiles count.
    state = TextField()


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
    sortBy = TextField()


class CalendarInstructorPreferencesQuerySerializer(serializers.Serializer):
    instructorUuid = OptionalUUIDField(
        error_messages={"invalid": "Nieprawidłowy identyfikator instruktora."}
    )


class PublicSchoolSearchQuerySerializer(PagedQuerySerializer):
    category = TextField()
    query = TextField()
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
    theoryMode = TextField()
    startsBefore = LenientDateField()
    minRating = TextField()
    minPassRate = TextField()
    verifiedOnly = TextField()
    weekend = TextField()


class PublicReviewListQuerySerializer(PagedQuerySerializer):
    search = TextField()
    rating = TextField()
    category = TextField()
    sortBy = TextField()
