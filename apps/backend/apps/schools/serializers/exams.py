from django.utils import timezone
from rest_framework import serializers

from apps.common.date_fields import BoundedDateTimeField
from apps.theory.constants import MAX_SCORE, PASS_SCORE

from ..exam_rules import exam_result_can_be_recorded
from ..models import (
    CourseEnrollment,
    CourseExam,
    CourseExamKind,
    CourseExamStatus,
    CourseExamType,
    SchoolStaffMembership,
    SchoolStaffMembershipStatus,
)
from ..permission_key_sets import EXAM_MANAGE_PERMISSION_KEYS
from ..permissions import has_any_school_permission
from ..selectors.students import get_scoped_enrollment_ids
from ..services.course_closure import assert_enrollment_open
from ..services.readiness import sync_readiness_from_exam

EXAM_TERM_REQUIRED = "Podaj termin egzaminu."


class CourseExamWriteSerializer(serializers.Serializer):
    enrollmentUuid = serializers.UUIDField(required=False)
    examKind = serializers.ChoiceField(choices=CourseExamKind.values)
    examType = serializers.ChoiceField(choices=CourseExamType.values)
    status = serializers.ChoiceField(
        choices=CourseExamStatus.choices, default=CourseExamStatus.SCHEDULED
    )
    scheduledAt = BoundedDateTimeField(
        error_messages={"required": EXAM_TERM_REQUIRED, "null": EXAM_TERM_REQUIRED}
    )
    theoryPoints = serializers.IntegerField(
        required=False, allow_null=True, min_value=0, max_value=74
    )
    practicePassed = serializers.BooleanField(required=False, allow_null=True)
    resultNote = serializers.CharField(required=False, allow_blank=True, max_length=1000)
    # Who ran the exam and what it covered, internal exam matters only: a WORD
    # term is the state's document rather than the school's own.
    examinerUuid = serializers.UUIDField(required=False, allow_null=True)
    courseScope = serializers.CharField(required=False, allow_blank=True, max_length=2000)

    default_error_messages = {
        "enrollment_required": "Wybierz kursanta, którego dotyczy egzamin.",
        "state_only": "Kursant może samodzielnie dodać tylko termin egzaminu WORD.",
        "internal_only": "Pracownik szkoły może zarządzać tylko egzaminami wewnętrznymi.",
        "theory_points_only": "Punkty można uzupełnić tylko dla egzaminu teoretycznego.",
        "practice_result_only": "Wynik praktyczny można uzupełnić tylko dla egzaminu praktycznego.",
        "school_mismatch": "Ten kurs nie należy do wybranej szkoły.",
        "state_practical_result_admin_only": (
            "Wynik egzaminu praktycznego WORD może być uzupełniony tylko w panelu administratora."
        ),
        "examiner_required": "Wybierz egzaminatora.",
        "examiner_internal_only": "Egzaminatora można przypisać tylko egzaminowi wewnętrznemu.",
        "course_scope_internal_only": "Zakres egzaminu można opisać tylko dla egzaminu wewnętrznego.",
        "examiner_invalid": (
            "Wybrany egzaminator nie jest aktywnym pracownikiem szkoły "
            "uprawnionym do zarządzania egzaminami."
        ),
        "scheduled_before_course_start": (
            "Termin egzaminu nie może być wcześniejszy niż data rozpoczęcia kursu."
        ),
        "scheduled_at_conflict": (
            "Ten kursant ma już zaplanowany inny egzamin dokładnie na ten sam termin. "
            "Zmień godzinę albo odwołaj wcześniejszy wpis."
        ),
        "result_before_term": "Wynik można wpisać dopiero po terminie egzaminu.",
        # The state exam's pass mark, which the school's own theory exam follows.
        "theory_points_contradict_status": (
            f"Egzamin teoretyczny jest zdany od {PASS_SCORE} z {MAX_SCORE} pkt. "
            "Popraw liczbę punktów albo wynik."
        ),
    }

    def validate(self, attrs):
        # Reached by an edit of an exam saved before the term was required.
        if attrs.get("scheduledAt") is None:
            raise serializers.ValidationError({"scheduledAt": EXAM_TERM_REQUIRED}, code="required")

        exam_type = attrs.get("examType")
        if exam_type == CourseExamType.PRACTICAL and attrs.get("theoryPoints") is not None:
            raise serializers.ValidationError(
                {"theoryPoints": self.error_messages["theory_points_only"]},
                code="theory_points_only",
            )
        if exam_type == CourseExamType.THEORY and attrs.get("practicePassed") is not None:
            raise serializers.ValidationError(
                {"practicePassed": self.error_messages["practice_result_only"]},
                code="practice_result_only",
            )

        exam_kind = attrs.get("examKind")
        status = attrs.get("status")
        status_was_submitted = "status" in self.initial_data
        # A change, not just the key, and read from the raw request rather than
        # `attrs`, which the update serializer has already defaulted from the
        # instance: a resubmitted null would otherwise erase a stored result.
        instance = self.context.get("instance")
        current_practice_passed = getattr(instance, "practice_passed", None)
        practice_result_was_submitted = (
            "practicePassed" in self.initial_data
            and self.initial_data["practicePassed"] != current_practice_passed
        )
        state_practical_result_was_submitted = (
            exam_kind == CourseExamKind.STATE
            and exam_type == CourseExamType.PRACTICAL
            and (
                practice_result_was_submitted
                or (
                    status_was_submitted
                    and status in (CourseExamStatus.PASSED, CourseExamStatus.FAILED)
                )
            )
        )
        if state_practical_result_was_submitted:
            self.fail("state_practical_result_admin_only")

        if exam_type == CourseExamType.PRACTICAL and status in (
            CourseExamStatus.PASSED,
            CourseExamStatus.FAILED,
        ):
            attrs["practicePassed"] = status == CourseExamStatus.PASSED

        if exam_kind == CourseExamKind.INTERNAL and attrs.get("examinerUuid") is None:
            raise serializers.ValidationError(
                {"examinerUuid": self.error_messages["examiner_required"]},
                code="examiner_required",
            )
        if exam_kind != CourseExamKind.INTERNAL:
            if attrs.get("examinerUuid") is not None:
                raise serializers.ValidationError(
                    {"examinerUuid": self.error_messages["examiner_internal_only"]},
                    code="examiner_internal_only",
                )
            if attrs.get("courseScope"):
                raise serializers.ValidationError(
                    {"courseScope": self.error_messages["course_scope_internal_only"]},
                    code="course_scope_internal_only",
                )

        # A WORD theory result is the learner's to record, so the term guards it on every path.
        if exam_kind == CourseExamKind.INTERNAL or exam_type == CourseExamType.THEORY:
            self._validate_result_after_term(attrs, status)
        if exam_kind == CourseExamKind.INTERNAL:
            self._validate_internal_pass_mark(attrs, exam_type, status)

        return attrs

    def _validate_result_after_term(self, attrs, status):
        has_result = (
            status in (CourseExamStatus.PASSED, CourseExamStatus.FAILED)
            or attrs.get("theoryPoints") is not None
            or attrs.get("practicePassed") is not None
        )
        if has_result and not exam_result_can_be_recorded(attrs["scheduledAt"]):
            raise serializers.ValidationError(
                {"scheduledAt": self.error_messages["result_before_term"]},
                code="result_before_term",
            )

    def _validate_internal_pass_mark(self, attrs, exam_type, status):
        decided = status in (CourseExamStatus.PASSED, CourseExamStatus.FAILED)
        theory_points = attrs.get("theoryPoints")
        if exam_type != CourseExamType.THEORY or theory_points is None or not decided:
            return
        if (theory_points >= PASS_SCORE) != (status == CourseExamStatus.PASSED):
            raise serializers.ValidationError(
                {"theoryPoints": self.error_messages["theory_points_contradict_status"]},
                code="theory_points_contradict_status",
            )

    def get_enrollment(self, *, membership=None, enrollment=None):
        if enrollment is not None:
            return enrollment
        enrollment_uuid = self.validated_data.get("enrollmentUuid")
        if enrollment_uuid is None:
            self.fail("enrollment_required")
        queryset = CourseEnrollment.objects.select_related("user", "school", "course_offer")
        if membership is not None:
            # The narrowing the exam list already applies, so read and write
            # scope agree: `exams:manage` sits on branch-scoped members too, and
            # school alone let them reassign an exam outside their own scope.
            queryset = queryset.filter(
                school=membership.school,
                pk__in=get_scoped_enrollment_ids(membership),
            )
        try:
            return queryset.get(uuid=enrollment_uuid)
        except CourseEnrollment.DoesNotExist:
            self.fail("school_mismatch")

    def _validate_scheduled_at(self, enrollment, *, instance=None):
        """`scheduledAt` sits inside the course and is unique per person.

        Without the rule an exam could land before the course began, or twice on the same minute from a duplicate submission.
        """
        if "scheduledAt" not in self.validated_data:
            return
        scheduled_at = self.validated_data["scheduledAt"]
        if scheduled_at is None:
            return

        if timezone.localtime(scheduled_at).date() < enrollment.started_at:
            self.fail("scheduled_before_course_start")

        conflicting_exams = CourseExam.objects.filter(
            enrollment=enrollment,
            scheduled_at=scheduled_at,
        ).exclude(status=CourseExamStatus.CANCELLED)
        if instance is not None:
            conflicting_exams = conflicting_exams.exclude(pk=instance.pk)
        if conflicting_exams.exists():
            self.fail("scheduled_at_conflict")

    def _resolve_examiner(self, school, *, instance=None):
        if "examinerUuid" not in self.validated_data:
            return None
        examiner_uuid = self.validated_data["examinerUuid"]
        if examiner_uuid is None:
            return None
        # An unchanged examiner is not re-validated against today's state: the
        # form resubmits the whole exam, so treating it as newly chosen would
        # lock every later edit once that person is deactivated.
        if (
            instance is not None
            and instance.examiner_id
            and instance.examiner.user.uuid == examiner_uuid
        ):
            return instance.examiner
        membership = (
            SchoolStaffMembership.objects.select_related("user")
            .filter(
                school=school,
                user__uuid=examiner_uuid,
                status=SchoolStaffMembershipStatus.ACTIVE,
            )
            .first()
        )
        if membership is None or not has_any_school_permission(
            membership, EXAM_MANAGE_PERMISSION_KEYS
        ):
            self.fail("examiner_invalid")
        return membership

    def save(
        self,
        *,
        user,
        membership=None,
        enrollment=None,
        instance=None,
        allow_internal=True,
        allow_state=True,
    ):
        if not allow_internal and self.validated_data["examKind"] != CourseExamKind.STATE:
            self.fail("state_only")
        if not allow_state and self.validated_data["examKind"] == CourseExamKind.STATE:
            self.fail("internal_only")

        enrollment = self.get_enrollment(membership=membership, enrollment=enrollment)
        if membership is not None and enrollment.school_id != membership.school_id:
            self.fail("school_mismatch")

        if instance is None:
            assert_enrollment_open(enrollment)
        self._validate_scheduled_at(enrollment, instance=instance)

        payload = {
            "enrollment": enrollment,
            "school": enrollment.school,
            "kind": self.validated_data["examKind"],
            "type": self.validated_data["examType"],
            "status": self.validated_data.get("status", CourseExamStatus.SCHEDULED),
            "scheduled_at": self.validated_data.get("scheduledAt"),
            "theory_points": self.validated_data.get("theoryPoints"),
            "practice_passed": self.validated_data.get("practicePassed"),
            "result_note": self.validated_data.get("resultNote", "").strip(),
            "examiner": self._resolve_examiner(enrollment.school, instance=instance),
            "course_scope": self.validated_data.get("courseScope", "").strip(),
            "updated_by": user,
        }

        if instance is None:
            payload["created_by"] = user
            exam = CourseExam.objects.create(**payload)
        else:
            for field, value in payload.items():
                setattr(instance, field, value)
            instance.save()
            exam = instance

        sync_readiness_from_exam(exam, updated_by=user)
        return exam


class CourseExamUpdateSerializer(CourseExamWriteSerializer):
    examKind = serializers.ChoiceField(choices=CourseExamKind.values, required=False)
    examType = serializers.ChoiceField(choices=CourseExamType.values, required=False)
    status = serializers.ChoiceField(choices=CourseExamStatus.choices, required=False)
    scheduledAt = BoundedDateTimeField(required=False, error_messages={"null": EXAM_TERM_REQUIRED})
    # The client's own copy of `updatedAt`, echoed back so the view can tell a
    # stale read from the current row. Optional, so a caller that does not send
    # it keeps writing unconditionally.
    expectedUpdatedAt = BoundedDateTimeField(required=False)

    # What the internal exam sheet puts under the examiner's signature.
    # Changing any of these after that signature would leave the
    # printed document claiming a result nobody signed for.
    SHEET_LOCKED_FIELDS = (
        ("examKind", "kind"),
        ("examType", "type"),
        ("status", "status"),
        ("theoryPoints", "theory_points"),
        ("practicePassed", "practice_passed"),
    )

    def validate(self, attrs):
        instance = self.context.get("instance")
        if instance is not None:
            self._reject_changes_to_a_signed_sheet(attrs, instance)
            attrs.setdefault("examKind", instance.kind)
            attrs.setdefault("examType", instance.type)
            attrs.setdefault("status", instance.status)
            attrs.setdefault("scheduledAt", instance.scheduled_at)
            attrs.setdefault("theoryPoints", instance.theory_points)
            attrs.setdefault("practicePassed", instance.practice_passed)
            attrs.setdefault("resultNote", instance.result_note)
            attrs.setdefault("examinerUuid", self._current_examiner_uuid(instance))
            attrs.setdefault("courseScope", instance.course_scope)
        return super().validate(attrs)

    @staticmethod
    def _current_examiner_uuid(instance):
        return instance.examiner.user.uuid if instance.examiner_id else None

    def _reject_changes_to_a_signed_sheet(self, attrs, instance):
        if instance.kind != CourseExamKind.INTERNAL or instance.examiner_signed_at is None:
            return
        changed = [
            key
            for key, field in self.SHEET_LOCKED_FIELDS
            if key in attrs and attrs[key] != getattr(instance, field)
        ]
        # The signed sheet names the student who was examined, so reassigning
        # the exam to a different enrollment would put the examiner's
        # signature under an exam that student never took.
        reassigned = (
            "enrollmentUuid" in attrs and attrs["enrollmentUuid"] != instance.enrollment.uuid
        )
        # Same reasoning extends to who the sheet names as the examiner and
        # what it says was covered: both sit under the examiner's signature,
        # so changing either afterwards would misattribute a signed document.
        examiner_changed = "examinerUuid" in attrs and attrs[
            "examinerUuid"
        ] != self._current_examiner_uuid(instance)
        scope_changed = "courseScope" in attrs and attrs["courseScope"] != instance.course_scope
        if changed or reassigned or examiner_changed or scope_changed:
            raise serializers.ValidationError(
                {
                    "detail": (
                        "Arkusz egzaminu jest podpisany, wyniku ani kursanta nie można "
                        "już zmienić. Powtórzony egzamin zapisz jako nowe podejście."
                    )
                },
                code="exam_sheet_signed",
            )
