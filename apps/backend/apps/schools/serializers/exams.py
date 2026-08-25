from rest_framework import serializers

from ..models import CourseEnrollment, CourseExam, CourseExamKind, CourseExamStatus, CourseExamType
from ..presenters.users import get_user_display_name
from ..selectors.students import get_scoped_enrollment_ids
from ..services.readiness import get_exam_display_label, sync_readiness_from_exam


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
    label = serializers.SerializerMethodField()

    class Meta:
        model = CourseExam
        fields = (
            "uuid",
            "enrollmentUuid",
            "studentName",
            "studentEmail",
            "category",
            "courseLabel",
            "examKind",
            "examType",
            "label",
            "status",
            "scheduledAt",
            "theoryPoints",
            "practicePassed",
            "resultNote",
            "createdAt",
            "updatedAt",
        )

    createdAt = serializers.DateTimeField(source="created_at")
    updatedAt = serializers.DateTimeField(source="updated_at")

    def get_studentName(self, exam):
        return get_user_display_name(exam.enrollment.user)

    def get_label(self, exam):
        return get_exam_display_label(exam)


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
        return super().validate(attrs)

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
        if changed or reassigned:
            raise serializers.ValidationError(
                {
                    "detail": (
                        "Arkusz egzaminu jest podpisany, wyniku ani kursanta nie można "
                        "już zmienić. Powtórzony egzamin zapisz jako nowe podejście."
                    )
                }
            )
