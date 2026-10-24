from rest_framework import serializers

from apps.common.date_fields import BoundedDateTimeField
from apps.theory.constants import MAX_SCORE, PASS_SCORE

from ..exam_rules import exam_result_can_be_recorded
from ..models import CourseExamKind, CourseExamStatus, CourseExamType

EXAM_TERM_REQUIRED = "Podaj termin egzaminu."


def _to_minute(moment):
    return moment.replace(second=0, microsecond=0) if moment is not None else None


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
        "theory_points_only": "Punkty można uzupełnić tylko dla egzaminu teoretycznego.",
        "practice_result_only": "Wynik praktyczny można uzupełnić tylko dla egzaminu praktycznego.",
        "state_practical_result_admin_only": (
            "Wynik egzaminu praktycznego WORD może być uzupełniony tylko w panelu administratora."
        ),
        "examiner_required": "Wybierz egzaminatora.",
        "examiner_internal_only": "Egzaminatora można przypisać tylko egzaminowi wewnętrznemu.",
        "course_scope_internal_only": "Zakres egzaminu można opisać tylko dla egzaminu wewnętrznego.",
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
        attrs = super().validate(attrs)
        if instance is not None:
            self._reject_moving_a_recorded_word_practical(attrs, instance)
        return attrs

    # The pass rate counts a WORD practical by its status inside a window of its term,
    # so a learner moving any of these would take an administrator's result out of it.
    def _reject_moving_a_recorded_word_practical(self, attrs, instance):
        recorded = instance.practice_passed is not None or instance.status in (
            CourseExamStatus.PASSED,
            CourseExamStatus.FAILED,
        )
        if not (
            recorded
            and instance.kind == CourseExamKind.STATE
            and instance.type == CourseExamType.PRACTICAL
        ):
            return
        if (attrs["status"], attrs["examType"], attrs["scheduledAt"]) != (
            instance.status,
            instance.type,
            instance.scheduled_at,
        ):
            raise serializers.ValidationError(
                "Wynik tego egzaminu praktycznego WORD jest już wpisany, więc nie można "
                "zmienić jego statusu, typu ani terminu.",
                code="state_practical_result_locked",
            )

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
        # The sheet prints the term to the minute, the panel form resends it the same way,
        # and the note as stored after trimming.
        term_changed = "scheduledAt" in attrs and _to_minute(attrs["scheduledAt"]) != _to_minute(
            instance.scheduled_at
        )
        note_changed = "resultNote" in attrs and attrs["resultNote"].strip() != instance.result_note
        if (
            changed
            or reassigned
            or examiner_changed
            or scope_changed
            or term_changed
            or note_changed
        ):
            raise serializers.ValidationError(
                {
                    "detail": (
                        "Arkusz egzaminu jest podpisany, więc wyniku, terminu, notatki ani "
                        "kursanta nie można już zmienić. Powtórzony egzamin zapisz jako nowe "
                        "podejście."
                    )
                },
                code="exam_sheet_signed",
            )
