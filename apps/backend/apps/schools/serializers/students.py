from datetime import datetime
from decimal import Decimal

from django.utils import timezone
from drf_spectacular.utils import extend_schema_field
from rest_framework import serializers

from apps.common.column_ceilings import INTEGER_CEILING
from apps.common.date_fields import BoundedDateField
from apps.users.names import name_validator
from apps.users.phone import PHONE_MAX_LENGTH, phone_validator
from apps.users.serializers.birth_date import validate_birth_date

from ..models import (
    CourseEnrollment,
    DataSensitivity,
)
from ..presenters.enrollments import build_enrollment_progress
from ..presenters.users import get_user_display_name
from ..selectors.course_settlement import get_course_settlement
from ..selectors.theory import get_theory_attendance_summary
from ..sensitivity import can_read_sensitivity
from .enrollments.instructors import get_enrollment_instructor_payload


class SchoolStudentWaitEstimateSerializer(serializers.Serializer):
    level = serializers.CharField()
    label = serializers.CharField()  # type: ignore[assignment]
    description = serializers.CharField()
    queuePosition = serializers.IntegerField(allow_null=True)
    waitingStudentsCount = serializers.IntegerField(min_value=0)
    instructorActiveStudentsCount = serializers.IntegerField(allow_null=True, min_value=0)


class SchoolStudentListItemSerializer(serializers.ModelSerializer):
    studentUuid = serializers.UUIDField(source="user.uuid")
    firstName = serializers.CharField(source="user.first_name", allow_blank=True)
    lastName = serializers.CharField(source="user.last_name", allow_blank=True)
    fullName = serializers.SerializerMethodField()
    email = serializers.EmailField(source="user.email")
    phoneNumber = serializers.CharField(source="user.phone", allow_blank=True)
    courseLabel = serializers.CharField(source="course_label", allow_blank=True)
    startedAt = serializers.DateField(source="started_at")
    lastLessonAt = serializers.DateTimeField(source="last_lesson_at", allow_null=True)
    nextLessonAt = serializers.SerializerMethodField()
    instructor = serializers.SerializerMethodField()
    totalPrice = serializers.SerializerMethodField()
    prepaidBeforeImport = serializers.SerializerMethodField()
    progress = serializers.SerializerMethodField()
    payment = serializers.SerializerMethodField()
    lessons = serializers.SerializerMethodField()

    def get_nextLessonAt(self, enrollment) -> datetime | None:
        """The next lesson, or nothing once that date has gone by.

        `next_lesson_at` is written when a lesson is settled, so an unsettled one leaves the column pointing at a date already past, and a stale value answers empty.
        """
        next_lesson_at = enrollment.next_lesson_at
        if next_lesson_at is None or next_lesson_at < timezone.now():
            return None

        return next_lesson_at

    def _can_read_money(self) -> bool:
        """Money needs the finance capability, not merely students:view.

        Fails closed without a membership, a serializer that cannot tell who is asking having no business answering with amounts.
        """
        return can_read_sensitivity(self.context.get("membership"), DataSensitivity.FINANCIAL)

    class Meta:
        model = CourseEnrollment
        fields: tuple[str, ...] = (
            "uuid",
            "studentUuid",
            "firstName",
            "lastName",
            "fullName",
            "email",
            "phoneNumber",
            "category",
            "courseLabel",
            "status",
            "startedAt",
            "lastLessonAt",
            "nextLessonAt",
            "instructor",
            "totalPrice",
            "prepaidBeforeImport",
            "progress",
            "payment",
            "lessons",
        )

    def get_fullName(self, enrollment) -> str:
        return get_user_display_name(enrollment.user)

    @extend_schema_field(serializers.DictField(allow_null=True))
    def get_instructor(self, enrollment):
        return get_enrollment_instructor_payload(
            enrollment, viewer_membership=self.context.get("membership")
        )

    @extend_schema_field(serializers.DictField())
    def get_progress(self, enrollment):
        theory_summaries = self.context.get("theory_attendance_summaries")
        if theory_summaries is not None:
            theory_summary = theory_summaries.get(enrollment.id, (0, 0, 0))
        else:
            theory_summary = get_theory_attendance_summary(enrollment)
        return build_enrollment_progress(enrollment, theory_summary)

    def get_totalPrice(self, enrollment) -> Decimal | None:
        return enrollment.total_price if self._can_read_money() else None

    def get_prepaidBeforeImport(self, enrollment) -> Decimal | None:
        """What this learner paid their school before it moved in.

        The same gate as the course price, because it says what somebody owes, and it appears in no finance report.
        """
        return enrollment.prepaid_before_import if self._can_read_money() else None

    @extend_schema_field(serializers.DictField())
    def get_payment(self, enrollment):
        """Payment state stays; the amount is what classification withholds.

        Whether a course is paid for is operational and the office schedules around it, so only the amount drops.
        """
        payment = getattr(enrollment, "payment", None)
        can_read_money = self._can_read_money()
        # Instalments, the checkout and money paid before import, not the checkout alone:
        # a pilot school records instalments and has no checkout at all.
        status = get_course_settlement(enrollment)["state"]

        if payment is None:
            return {
                "status": status,
                "amount": enrollment.total_price if can_read_money else None,
                "refundedAmount": 0 if can_read_money else None,
                "paidAt": None,
                "refundedAt": None,
            }

        return {
            "status": status,
            "amount": payment.amount if can_read_money else None,
            "refundedAmount": payment.refunded_amount if can_read_money else None,
            "paidAt": payment.paid_at,
            "refundedAt": payment.refunded_at,
        }

    @extend_schema_field(serializers.DictField())
    def get_lessons(self, enrollment):
        return {
            "scheduled": getattr(enrollment, "scheduled_lessons_count", 0),
            "completed": getattr(enrollment, "completed_lessons_count", 0),
            "cancelled": getattr(enrollment, "cancelled_lessons_count", 0),
            "noShow": getattr(enrollment, "no_show_lessons_count", 0),
        }


class SchoolStudentListResponseSerializer(serializers.Serializer):
    items = SchoolStudentListItemSerializer(many=True)
    totalCount = serializers.IntegerField(min_value=0)
    # Counted over the filter, not over the page on screen.
    activeCount = serializers.IntegerField(min_value=0)
    withoutInstructorCount = serializers.IntegerField(min_value=0)
    unpaidCount = serializers.IntegerField(min_value=0)


class SchoolStudentEnrollmentCreateSerializer(serializers.Serializer):
    """The office putting a learner on a course.

    The e-mail and nothing else, because it covers both cases and a picker over existing people would be a search surface over everyone's addresses.
    """

    email = serializers.EmailField(max_length=254)
    firstName = serializers.CharField(max_length=150, validators=[name_validator])
    lastName = serializers.CharField(max_length=150, validators=[name_validator])
    phone = serializers.CharField(
        required=False,
        allow_blank=True,
        max_length=PHONE_MAX_LENGTH,
        validators=[phone_validator],
    )
    # Optional, the office may not know it; it decides the guardian consent.
    birthDate = BoundedDateField(required=False, allow_null=True)

    offerUuid = serializers.UUIDField()
    variantUuid = serializers.UUIDField(required=False, allow_null=True)
    # Whole zloty, like every other price in the panel. Zero is allowed: a
    # school settling outside the system still records the enrolment, and a
    # price it has not agreed yet is nearer to nothing than to a guess.
    totalPrice = serializers.IntegerField(min_value=0, max_value=INTEGER_CEILING)
    startedAt = BoundedDateField(required=False, allow_null=True)
    # required exactly when the office is assigned to more than one
    # branch; the service decides, see `resolve_creation_branch`.
    branchUuid = serializers.UUIDField(required=False, allow_null=True)

    def validate_birthDate(self, value):
        return validate_birth_date(value)


class SchoolStudentBirthDateSerializer(serializers.Serializer):
    birthDate = BoundedDateField()

    def validate_birthDate(self, value):
        return validate_birth_date(value)


class SchoolStudentEnrollmentCreatedSerializer(serializers.Serializer):
    """The one field the panel needs to open the card it has just created."""

    uuid = serializers.UUIDField()


class SchoolStudentInvitationResponseSerializer(serializers.Serializer):
    """A confirmation, how long the e-mailed link works, and in development the link itself.

    The debug field is optional rather than absent, the schema describing what a client may receive.
    """

    detail = serializers.CharField()
    linkLifetime = serializers.CharField()
    debugInvitationUrl = serializers.CharField(required=False)
