from django.utils import timezone
from rest_framework import serializers

from ..models import (
    CourseEnrollment,
    CourseExam,
    CourseExamKind,
    CourseExamStatus,
    CourseExamType,
    SchoolStaffMembership,
    SchoolStaffMembershipStatus,
)
from ..permissions import EXAM_MANAGE_PERMISSION_KEYS, has_any_school_permission
from ..presenters.users import get_user_display_name
from ..selectors.students import get_scoped_enrollment_ids
from ..services.readiness import get_exam_display_label, sync_readiness_from_exam


class CourseExamExaminerOptionSerializer(serializers.Serializer):
    uuid = serializers.UUIDField(source="user.uuid")
    name = serializers.SerializerMethodField()

    def get_name(self, membership) -> str:
        return get_user_display_name(membership.user)


class CourseExamSerializer(serializers.ModelSerializer):
    examKind = serializers.CharField(source="kind")
    examType = serializers.CharField(source="type")
    scheduledAt = serializers.DateTimeField(source="scheduled_at", allow_null=True)
    theoryPoints = serializers.IntegerField(source="theory_points", allow_null=True)
    practicePassed = serializers.BooleanField(source="practice_passed", allow_null=True)
    resultNote = serializers.CharField(source="result_note", allow_blank=True)
    enrollmentUuid = serializers.UUIDField(source="enrollment.uuid")
    studentName = serializers.SerializerMethodField()
    studentEmail = serializers.EmailField(source="enrollment.user.email")
    category = serializers.CharField(source="enrollment.category")
    courseLabel = serializers.CharField(source="enrollment.course_label", allow_blank=True)
    # QA-11: the exam dialog tells apart one student's enrolments by the course
    # start date, and the exam's own row must carry it even when that enrolment
    # has left the active roster the dialog lists.
    startedAt = serializers.DateField(source="enrollment.started_at")
    label = serializers.SerializerMethodField()
    examinerUuid = serializers.SerializerMethodField()
    # QA-WEB-062 review: the edit dialog's examiner picker only offers staff
    # currently eligible to manage exams, so an already-recorded examiner who
    # was since deactivated or lost that permission would otherwise vanish
    # from the picker with no way to tell who it still is. Carrying the name
    # here lets the picker keep showing them alongside the eligible list.
    examinerName = serializers.SerializerMethodField()
    courseScope = serializers.CharField(source="course_scope", allow_blank=True)

    class Meta:
        model = CourseExam
        fields = (
            "uuid",
            "enrollmentUuid",
            "studentName",
            "studentEmail",
            "category",
            "courseLabel",
            "startedAt",
            "examKind",
            "examType",
            "label",
            "status",
            "scheduledAt",
            "theoryPoints",
            "practicePassed",
            "resultNote",
            "examinerUuid",
            "examinerName",
            "courseScope",
            "createdAt",
            "updatedAt",
        )

    createdAt = serializers.DateTimeField(source="created_at")
    updatedAt = serializers.DateTimeField(source="updated_at")

    def get_studentName(self, exam):
        return get_user_display_name(exam.enrollment.user)

    def get_label(self, exam):
        return get_exam_display_label(exam)

    def get_examinerUuid(self, exam):
        return exam.examiner.user.uuid if exam.examiner_id else None

    def get_examinerName(self, exam):
        return get_user_display_name(exam.examiner.user) if exam.examiner_id else ""


class CourseExamListResponseSerializer(serializers.Serializer):
    items = CourseExamSerializer(many=True)
    totalCount = serializers.IntegerField(min_value=0)
    scheduledCount = serializers.IntegerField(min_value=0)
    passedCount = serializers.IntegerField(min_value=0)
    failedCount = serializers.IntegerField(min_value=0)
    upcomingCount = serializers.IntegerField(min_value=0)


class PracticalExamAttemptSummarySerializer(serializers.Serializer):
    passRate = serializers.IntegerField(min_value=0, max_value=100)
    totalAttempts = serializers.IntegerField(min_value=0)
    countedAttempts = serializers.IntegerField(min_value=0)
    passedAttempts = serializers.IntegerField(min_value=0)
    failedAttempts = serializers.IntegerField(min_value=0)
    scheduledAttempts = serializers.IntegerField(min_value=0)
    cancelledAttempts = serializers.IntegerField(min_value=0)


class PassRateInstructorRowSerializer(serializers.Serializer):
    uuid = serializers.UUIDField()
    name = serializers.CharField()
    totalCount = serializers.IntegerField(min_value=0)
    passedCount = serializers.IntegerField(min_value=0)
    passRate = serializers.IntegerField(min_value=0, max_value=100)


class PassRateCategoryRowSerializer(serializers.Serializer):
    category = serializers.CharField()
    totalCount = serializers.IntegerField(min_value=0)
    passedCount = serializers.IntegerField(min_value=0)
    passRate = serializers.IntegerField(min_value=0, max_value=100)


class PassRateBreakdownSerializer(serializers.Serializer):
    instructors = PassRateInstructorRowSerializer(many=True)
    categories = PassRateCategoryRowSerializer(many=True)


class PracticalExamAttemptListResponseSerializer(serializers.Serializer):
    items = CourseExamSerializer(many=True)
    totalCount = serializers.IntegerField(min_value=0)
    summary = PracticalExamAttemptSummarySerializer()
    # L26-AN-06: the same population as the summary, split by who taught and by
    # category, so a school can compare itself with the starosta's published
    # analysis (art. 43 ust. 1 pkt 6) instead of guessing.
    breakdown = PassRateBreakdownSerializer()


class CourseExamWriteSerializer(serializers.Serializer):
    enrollmentUuid = serializers.UUIDField(required=False)
    examKind = serializers.ChoiceField(choices=CourseExamKind.values)
    examType = serializers.ChoiceField(choices=CourseExamType.values)
    status = serializers.ChoiceField(
        choices=CourseExamStatus.values, default=CourseExamStatus.SCHEDULED
    )
    scheduledAt = serializers.DateTimeField(required=False, allow_null=True)
    theoryPoints = serializers.IntegerField(
        required=False, allow_null=True, min_value=0, max_value=74
    )
    practicePassed = serializers.BooleanField(required=False, allow_null=True)
    resultNote = serializers.CharField(required=False, allow_blank=True, max_length=1000)
    # L26-EGZ-02: who ran the exam and what it covered, the two sheet fields
    # that used to have no write path at all (QA-WEB-062). Both are internal
    # exam matters only; a WORD term is the state's document, not the
    # school's own.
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
    }

    def validate(self, attrs):
        exam_type = attrs.get("examType")
        if exam_type == CourseExamType.PRACTICAL and attrs.get("theoryPoints") is not None:
            raise serializers.ValidationError(
                {"theoryPoints": self.error_messages["theory_points_only"]}
            )
        if exam_type == CourseExamType.THEORY and attrs.get("practicePassed") is not None:
            raise serializers.ValidationError(
                {"practicePassed": self.error_messages["practice_result_only"]}
            )

        exam_kind = attrs.get("examKind")
        status = attrs.get("status")
        status_was_submitted = "status" in self.initial_data
        # A change, not just the key: the field is nullable, so a client that
        # always serializes its optional keys (null instead of omitting them)
        # must not trip the admin-only guard below for a plain null that
        # matches what is already stored (`getattr` covers create, where
        # there is no instance yet and the stored value reads as `None`).
        # Comparing against the *raw* request rather than `attrs` matters for
        # updates specifically: `CourseExamUpdateSerializer.validate()`
        # defaults `attrs["practicePassed"]` from the existing instance
        # before calling this method, so `attrs` alone can't tell "untouched"
        # apart from "resubmitted unchanged". Requiring an actual change also
        # closes the other direction: an explicit `practicePassed: null`
        # would otherwise sail through this guard and then silently erase an
        # already-recorded result in `save()` below.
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

        if exam_kind != CourseExamKind.INTERNAL:
            if attrs.get("examinerUuid") is not None:
                raise serializers.ValidationError(
                    {"examinerUuid": self.error_messages["examiner_internal_only"]}
                )
            if attrs.get("courseScope"):
                raise serializers.ValidationError(
                    {"courseScope": self.error_messages["course_scope_internal_only"]}
                )

        return attrs

    def get_enrollment(self, *, membership=None, enrollment=None):
        if enrollment is not None:
            return enrollment
        enrollment_uuid = self.validated_data.get("enrollmentUuid")
        if enrollment_uuid is None:
            self.fail("enrollment_required")
        queryset = CourseEnrollment.objects.select_related("user", "school", "course_offer")
        if membership is not None:
            # School alone was too wide: `exams:manage` sits on branch-scoped
            # office members and on instructors granted the key by hand
            # (L26-EGZ-01), and either could otherwise create or reassign an
            # exam onto a student outside their own object scope (ABAC-02).
            # `get_scoped_enrollment_ids` is the same narrowing the exam list
            # queryset already applies, so read and write scope now agree.
            queryset = queryset.filter(
                school=membership.school,
                pk__in=get_scoped_enrollment_ids(membership),
            )
        try:
            return queryset.get(uuid=enrollment_uuid)
        except CourseEnrollment.DoesNotExist:
            self.fail("school_mismatch")

    def _validate_scheduled_at(self, enrollment, *, instance=None):
        """QA-WEB-063: `scheduledAt` used to carry no rule at all, so a school
        or a student could record an exam for a course day that had not
        started yet, or two exams for the same person at the exact same
        minute (a duplicate submission, or two different exam types the
        office never noticed collide). Both symptoms trace back to this one
        missing check.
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
        # An unchanged examiner is not re-validated against today's
        # active/permission state. The panel form always resubmits the whole
        # exam (QA-WEB-062 review), so treating "unchanged" the same as "newly
        # chosen" would lock an exam out of every future edit, including ones
        # unrelated to the examiner, the moment that person is deactivated or
        # loses `exams:manage`.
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
    status = serializers.ChoiceField(choices=CourseExamStatus.values, required=False)
    # QA-WEB-068: the client's own copy of `updatedAt`, echoed back so the view
    # can tell a stale read from the current row before writing over it. Optional
    # so a caller that has not been updated to send it (today, no client outside
    # the school office exam dialog) keeps writing unconditionally, exactly as
    # before.
    expectedUpdatedAt = serializers.DateTimeField(required=False)

    # What the internal exam sheet puts under the examiner's signature
    # (L26-EGZ-02). Changing any of these after that signature would leave the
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
        # The signature is the examiner's and the student's, so reassigning
        # the exam to a different enrollment after it was signed would leave
        # the printed sheet attributing someone else's signature to them.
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
                }
            )
