from django.db.models import Q
from django.utils import timezone
from rest_framework import serializers

from ...models import CourseEnrollment, DrivingLesson, DrivingLessonStatus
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
    # QA-WEB-091: the enrollment `status` collapses "completed" and
    # "interrupted" into the same INACTIVE value, so a closed course needs its
    # own reason exposed too, the same one the school panel already shows
    # (StudentCourseClosureCard). `closureReasonLabel` reuses Django's choice
    # display rather than duplicating the Polish label here, so it can never
    # drift from what the school sees. Blank/null on a course that never closed.
    closedAt = serializers.DateTimeField(source="closed_at", allow_null=True)
    closureReason = serializers.CharField(source="closure_reason", allow_blank=True)
    closureReasonLabel = serializers.CharField(source="get_closure_reason_display")
    closureNote = serializers.CharField(source="closure_note", allow_blank=True)
    nextLesson = serializers.SerializerMethodField()
    # QA-WEB-014: a SCHEDULED lesson the school has not closed yet is still the
    # learner's most relevant lesson even once its end passed, but its status
    # stays "scheduled" (a shared, closed enum other consumers of
    # DrivingLessonSerializer rely on) rather than switching to the calendar's
    # student-only pseudo-status. This sibling flag carries that distinction
    # instead, so `nextLesson.status` never gains a value web/mobile schemas
    # do not expect.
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

    def get_school(self, enrollment):
        return {
            "uuid": str(enrollment.school.uuid),
            "name": enrollment.school.name,
            "city": enrollment.school.city,
            "phone": enrollment.school.phone,
            "email": enrollment.school.email,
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
                    # QA-WEB-014: a SCHEDULED lesson the school has not closed
                    # yet stays relevant even once its end passed (it is
                    # awaiting the school's decision, not gone); a PROPOSED one
                    # that never got confirmed genuinely expires and drops off.
                    Q(status=DrivingLessonStatus.SCHEDULED)
                    | Q(status=DrivingLessonStatus.PROPOSED, ends_at__gte=timezone.now()),
                )
                .order_by("starts_at", "id")
                .first()
            )

        cache[enrollment.pk] = lesson
        return lesson

    def get_nextLesson(self, enrollment):
        lesson = self._resolve_next_lesson(enrollment)
        if lesson is None:
            return None

        return DrivingLessonSerializer(lesson, context=self.context).data

    def get_nextLessonAwaitingSchoolConfirmation(self, enrollment):
        lesson = self._resolve_next_lesson(enrollment)
        if lesson is None:
            return False

        display_status, _label, _tone = _student_lesson_status(lesson)
        return display_status == STUDENT_LESSON_AWAITING_SCHOOL_CONFIRMATION_STATUS

    def get_instructor(self, enrollment):
        return get_enrollment_instructor_payload(enrollment)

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

    def get_installments(self, enrollment):
        """What the school agreed with this learner, and what it has recorded.

        PANEL-02. ``payment`` above is a Drively checkout transaction, so it is
        null for everybody the school entered itself, which is everybody during
        the pilot. Money that arrives in cash or by transfer is recorded by the
        office as an instalment, and until now the learner could not see any of
        it: three of their screens said "Brak płatności" while the panel showed
        the same course paid.

        Built by the same service the panel uses, minus ``note``. The note is
        the office writing to itself ("dopłata po rozmowie z mamą"), and a
        column nobody wrote for the learner is not a column to hand them.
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

    def get_review(self, enrollment):
        review = getattr(enrollment, "review", None)
        if review is None:
            return None
        return SchoolReviewSerializer(review, context=self.context).data

    def get_chatUnreadCount(self, enrollment):
        request = self.context.get("request")
        user = getattr(request, "user", None)
        if user is None or not getattr(user, "is_authenticated", False):
            return 0
        last_read_at = _get_last_read_at(enrollment, user)
        return enrollment.chat_messages.filter(
            _unread_filter(enrollment, user, last_read_at)
        ).count()

    def get_progress(self, enrollment):
        # QA-DATA-002: theory_done stopped being written once L26-TEO-01 shipped
        # the attendance register. Same fallback rule as the certificate gate
        # and course closure: the register's hours win, theory_done only stands
        # in for a school that keeps no register at all.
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
