from datetime import datetime

from django.db.models import Q
from django.utils import timezone
from drf_spectacular.utils import extend_schema_field
from rest_framework import serializers

from apps.licensing.models import LicenseCategory

from ...models import (
    CourseClosureReason,
    CourseEnrollment,
    DrivingLesson,
    DrivingLessonStatus,
    TrainingCompletionCertificate,
)
from ...selectors.theory import get_theory_attendance_summary
from ...services.course_chat import _get_last_read_at, _unread_filter
from ...services.installments import build_installment_summary
from ...services.lessons import (
    get_scheduled_course_practice_units,
    get_used_course_practice_units,
)
from ...services.student_calendar import (
    STUDENT_LESSON_AWAITING_SCHOOL_CONFIRMATION_STATUS,
    _student_lesson_status,
)
from ..exams import CourseExamSerializer
from ..instructor_proposals import InstructorAssignmentProposalSerializer
from ..lessons import DrivingLessonSerializer
from ..reviews import SchoolReviewSerializer
from .instructors import get_enrollment_instructor_payload


class SchoolOfferCategorySerializer(serializers.Serializer):
    code = serializers.CharField()
    name = serializers.CharField()


class CourseEnrollmentSerializer(serializers.ModelSerializer):
    courseLabel = serializers.CharField(source="course_label", allow_blank=True)
    courseOfferUuid = serializers.UUIDField(source="course_offer.uuid", allow_null=True)
    courseVariantUuid = serializers.UUIDField(
        source="course_variant.uuid",
        allow_null=True,
    )
    selectedServiceAddons = serializers.JSONField(source="selected_service_addons")
    theoryMode = serializers.CharField(source="theory_mode")
    theoryModeLabel = serializers.CharField(source="theory_mode_label")
    theoryPriceDelta = serializers.IntegerField(source="theory_price_delta")
    totalPrice = serializers.IntegerField(source="total_price")
    startedAt = serializers.DateField(source="started_at")
    lastLessonAt = serializers.DateTimeField(source="last_lesson_at", allow_null=True)
    nextLessonAt = serializers.DateTimeField(source="next_lesson_at", allow_null=True)
    # `status` collapses "completed" and "interrupted" into one INACTIVE, so a
    # closed course carries its own reason, labelled through Django's choice
    # display rather than a second copy of the Polish text.
    closedAt = serializers.DateTimeField(source="closed_at", allow_null=True)
    closureReason = serializers.CharField(source="closure_reason", allow_blank=True)
    closureReasonLabel = serializers.CharField(source="get_closure_reason_display")
    closureNote = serializers.CharField(source="closure_note", allow_blank=True)
    # Only the date reaches the learner: the number and the signatory stay with the school.
    completionCertificateIssuedAt = serializers.SerializerMethodField()
    # What else this course's school teaches, asked only of a graduate.
    schoolOfferCategories = serializers.SerializerMethodField()
    nextLesson = serializers.SerializerMethodField()
    # A sibling flag rather than a new `status` value: the enum is shared with
    # every other consumer of the lesson serializer, so a lesson whose end has
    # passed and which the school has not closed says so here.
    nextLessonAwaitingSchoolConfirmation = serializers.SerializerMethodField()
    school = serializers.SerializerMethodField()
    instructor = serializers.SerializerMethodField()
    progress = serializers.SerializerMethodField()
    payment = serializers.SerializerMethodField()
    installments = serializers.SerializerMethodField()
    exams = serializers.SerializerMethodField()
    review = serializers.SerializerMethodField()
    instructorAssignmentProposals = serializers.SerializerMethodField()
    chatUnreadCount = serializers.SerializerMethodField()

    class Meta:
        model = CourseEnrollment
        fields = (
            "uuid",
            "category",
            "courseLabel",
            "courseOfferUuid",
            "courseVariantUuid",
            "status",
            "closedAt",
            "closureReason",
            "closureReasonLabel",
            "closureNote",
            "completionCertificateIssuedAt",
            "schoolOfferCategories",
            "school",
            "instructor",
            "startedAt",
            "lastLessonAt",
            "nextLessonAt",
            "nextLesson",
            "nextLessonAwaitingSchoolConfirmation",
            "selectedServiceAddons",
            "theoryMode",
            "theoryModeLabel",
            "theoryPriceDelta",
            "totalPrice",
            "progress",
            "payment",
            "installments",
            "exams",
            "review",
            "instructorAssignmentProposals",
            "chatUnreadCount",
        )

    def get_completionCertificateIssuedAt(self, enrollment) -> datetime | None:
        try:
            return enrollment.completion_certificate.issued_at
        except TrainingCompletionCertificate.DoesNotExist:
            return None

    @extend_schema_field(SchoolOfferCategorySerializer(many=True))
    def get_schoolOfferCategories(self, enrollment):
        # The school comes from the course, never from the request.
        if enrollment.closure_reason != CourseClosureReason.COMPLETED:
            return []
        categories = (
            LicenseCategory.objects.filter(
                is_active=True,
                school_course_offers__school_id=enrollment.school_id,
                school_course_offers__is_active=True,
            )
            .exclude(code=enrollment.category)
            .distinct()
            .order_by("code")
        )
        return [{"code": category.code, "name": category.name} for category in categories]

    @extend_schema_field(serializers.DictField())
    def get_school(self, enrollment):
        return {
            "uuid": str(enrollment.school.uuid),
            "name": enrollment.school.name,
            "city": enrollment.school.city,
            "phone": enrollment.school.phone,
            "email": enrollment.school.email,
            "website": enrollment.school.website,
        }

    def _resolve_next_lesson(self, enrollment):
        cache = self.__dict__.setdefault("_next_lesson_cache", {})
        if enrollment.pk in cache:
            return cache[enrollment.pk]

        prefetched_lessons = getattr(enrollment, "prefetched_upcoming_lessons", None)
        if prefetched_lessons is not None:
            lesson = prefetched_lessons[0] if prefetched_lessons else None
        else:
            lesson = (
                DrivingLesson.objects.select_related(
                    "category",
                    "enrollment",
                    "enrollment__user",
                    "instructor",
                    "instructor__user",
                    "school",
                    "vehicle",
                )
                .filter(
                    enrollment=enrollment,
                )
                .filter(
                    # A SCHEDULED lesson past its end awaits the school's
                    # decision and stays; an unconfirmed PROPOSED one expires.
                    Q(status=DrivingLessonStatus.SCHEDULED)
                    | Q(status=DrivingLessonStatus.PROPOSED, ends_at__gte=timezone.now()),
                )
                .order_by("starts_at", "id")
                .first()
            )

        cache[enrollment.pk] = lesson
        return lesson

    @extend_schema_field(DrivingLessonSerializer(allow_null=True))
    def get_nextLesson(self, enrollment):
        lesson = self._resolve_next_lesson(enrollment)
        if lesson is None:
            return None

        return DrivingLessonSerializer(lesson, context=self.context).data

    def get_nextLessonAwaitingSchoolConfirmation(self, enrollment) -> bool:
        lesson = self._resolve_next_lesson(enrollment)
        if lesson is None:
            return False

        display_status, _label, _tone = _student_lesson_status(lesson)
        return display_status == STUDENT_LESSON_AWAITING_SCHOOL_CONFIRMATION_STATUS

    @extend_schema_field(serializers.DictField(allow_null=True))
    def get_instructor(self, enrollment):
        return get_enrollment_instructor_payload(enrollment)

    @extend_schema_field(InstructorAssignmentProposalSerializer(many=True))
    def get_instructorAssignmentProposals(self, enrollment):
        proposals = getattr(
            enrollment,
            "prefetched_instructor_assignment_proposals",
            None,
        )
        if proposals is None:
            proposals = enrollment.instructor_assignment_proposals.select_related(
                "proposed_instructor",
                "proposed_instructor__user",
                "previous_preferred_instructor",
                "previous_assigned_instructor",
                "previous_assigned_instructor__user",
                "created_by",
            ).order_by("-created_at", "-id")
        return InstructorAssignmentProposalSerializer(proposals, many=True).data

    @extend_schema_field(serializers.DictField())
    def get_installments(self, enrollment):
        """What the school agreed with this learner, and what it has recorded.

        ``payment`` above covers only a Drively checkout, so cash and transfers reach the learner through the instalments, built by the panel's own service minus ``note``, which the office writes to itself.
        """
        summary = build_installment_summary(
            enrollment,
            installments=getattr(enrollment, "prefetched_installments", None),
        )
        return {
            **summary,
            "installments": [
                {key: value for key, value in item.items() if key != "note"}
                for item in summary["installments"]
            ],
        }

    @extend_schema_field(serializers.DictField(allow_null=True))
    def get_payment(self, enrollment):
        payment = getattr(enrollment, "payment", None)
        if payment is None:
            return None

        return {
            "status": payment.status,
            "amount": payment.amount,
            "refundedAmount": payment.refunded_amount,
            "provider": payment.provider,
            "providerReference": payment.provider_reference,
            "paidAt": payment.paid_at,
            "refundedAt": payment.refunded_at,
        }

    @extend_schema_field(CourseExamSerializer(many=True))
    def get_exams(self, enrollment):
        exams = getattr(enrollment, "prefetched_course_exams", None)
        if exams is None:
            exams = enrollment.exams.select_related(
                "enrollment",
                "enrollment__user",
            ).order_by(
                "scheduled_at",
                "created_at",
                "id",
            )
        return CourseExamSerializer(exams, many=True).data

    @extend_schema_field(SchoolReviewSerializer(allow_null=True))
    def get_review(self, enrollment):
        review = getattr(enrollment, "review", None)
        if review is None:
            return None
        return SchoolReviewSerializer(review, context=self.context).data

    def get_chatUnreadCount(self, enrollment) -> int:
        request = self.context.get("request")
        user = getattr(request, "user", None)
        if user is None or not getattr(user, "is_authenticated", False):
            return 0
        last_read_at = _get_last_read_at(enrollment, user)
        return enrollment.chat_messages.filter(
            _unread_filter(enrollment, user, last_read_at)
        ).count()

    @extend_schema_field(serializers.DictField())
    def get_progress(self, enrollment):
        # The register's hours win, as at the certificate gate and at closure,
        # and theory_done stands in only for a school that keeps no register.
        _, theory_total, theory_hours = get_theory_attendance_summary(enrollment)
        theory_done = theory_hours if theory_total else enrollment.theory_done

        return {
            "theory": {
                "done": theory_done,
                "required": enrollment.theory_required,
            },
            "firstAid": {
                "done": enrollment.first_aid_done,
                "required": enrollment.first_aid_required,
            },
            "practice": {
                "done": enrollment.practice_done,
                "required": enrollment.practice_required,
                "used": get_used_course_practice_units(enrollment),
                "reserved": get_scheduled_course_practice_units(enrollment),
            },
        }


__all__ = ["CourseEnrollmentSerializer"]
