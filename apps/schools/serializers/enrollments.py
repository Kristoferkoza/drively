from .common import (
    CourseEnrollment,
    CourseEnrollmentStatus,
    CoursePaymentStatus,
    DrivingLesson,
    DrivingLessonStatus,
    SchoolStaffMembership,
    WORK_PERMISSION_LABELS,
    build_eligibility,
    serializers,
    timezone,
)
from ..permissions import has_school_permission
from ..services.payment_providers import (
    PaymentScenario,
    create_course_enrollment_payment,
    normalize_payment_scenario,
)
from ..services.readiness import sync_required_course_documents
from .exams import CourseExamSerializer
from .lessons import DrivingLessonSerializer
from .reviews import SchoolReviewSerializer


def format_enrollment_eligibility_error(eligibility):
    if eligibility["status"] == "MISSING_BIRTH_DATE":
        return "Uzupełnij datę urodzenia w profilu, aby zapisać się na ten kurs."

    if eligibility["status"] == "REQUIRES_EXISTING_LICENSE":
        required_category = eligibility["requiresExistingLicenseCategory"]
        if required_category:
            return (
                "Ta kategoria wymaga wcześniejszego posiadania prawa jazdy "
                f"kat. {required_category}."
            )

        return "Nie spełniasz wymagań dotyczących wcześniejszych uprawnień."

    eligible_from = eligibility["eligibleFrom"]
    if eligible_from:
        return (
            "Możesz rozpocząć tę kategorię najwcześniej "
            f"{eligible_from.strftime('%d.%m.%Y')}."
        )

    return "Nie spełniasz jeszcze wymagań formalnych dla tej kategorii prawa jazdy."


class CourseEnrollmentSerializer(serializers.ModelSerializer):
    courseLabel = serializers.CharField(source="course_label", allow_blank=True)
    courseOfferUuid = serializers.UUIDField(source="course_offer.uuid", allow_null=True)
    selectedExtraUuids = serializers.JSONField(source="selected_extra_uuids")
    totalPrice = serializers.IntegerField(source="total_price")
    startedAt = serializers.DateField(source="started_at")
    lastLessonAt = serializers.DateTimeField(source="last_lesson_at", allow_null=True)
    nextLessonAt = serializers.DateTimeField(source="next_lesson_at", allow_null=True)
    nextLesson = serializers.SerializerMethodField()
    school = serializers.SerializerMethodField()
    instructor = serializers.SerializerMethodField()
    progress = serializers.SerializerMethodField()
    payment = serializers.SerializerMethodField()
    exams = serializers.SerializerMethodField()
    review = serializers.SerializerMethodField()

    class Meta:
        model = CourseEnrollment
        fields = (
            "uuid",
            "category",
            "courseLabel",
            "courseOfferUuid",
            "status",
            "school",
            "instructor",
            "startedAt",
            "lastLessonAt",
            "nextLessonAt",
            "nextLesson",
            "selectedExtraUuids",
            "totalPrice",
            "progress",
            "payment",
            "exams",
            "review",
        )

    def get_school(self, enrollment):
        return {
            "uuid": str(enrollment.school.uuid),
            "name": enrollment.school.name,
            "city": enrollment.school.city,
            "phone": enrollment.school.phone,
            "email": enrollment.school.email,
        }

    def get_nextLesson(self, enrollment):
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
                    status=DrivingLessonStatus.SCHEDULED,
                    ends_at__gte=timezone.now(),
                )
                .order_by("starts_at", "id")
                .first()
            )

        if lesson is None:
            return None

        return DrivingLessonSerializer(lesson, context=self.context).data

    def get_instructor(self, enrollment):
        return {
            "name": enrollment.instructor_name or "Instruktor nieprzypisany",
            "phone": enrollment.instructor_phone or None,
        }

    def get_payment(self, enrollment):
        payment = getattr(enrollment, "payment", None)
        if payment is None:
            return None

        return {
            "status": payment.status,
            "amount": payment.amount,
            "provider": payment.provider,
            "providerReference": payment.provider_reference,
            "paidAt": payment.paid_at,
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

    def get_progress(self, enrollment):
        return {
            "theory": {
                "done": enrollment.theory_done,
                "required": enrollment.theory_required,
            },
            "firstAid": {
                "done": enrollment.first_aid_done,
                "required": enrollment.first_aid_required,
            },
            "practice": {
                "done": enrollment.practice_done,
                "required": enrollment.practice_required,
            },
        }


class CourseEnrollmentCreateSerializer(serializers.Serializer):
    selectedInstructorUuid = serializers.UUIDField(required=False, allow_null=True)
    selectedExtraUuids = serializers.ListField(
        child=serializers.UUIDField(),
        required=False,
        allow_empty=True,
    )
    acceptedTerms = serializers.BooleanField(write_only=True)
    acceptedPolicy = serializers.BooleanField(write_only=True)
    paymentScenario = serializers.ChoiceField(
        choices=PaymentScenario.choices(),
        default=PaymentScenario.SUCCESS.value,
        required=False,
        write_only=True,
    )

    default_error_messages = {
        "terms_required": "Zaakceptuj regulamin i politykę zwrotów, aby zapisać się na kurs.",
        "not_eligible": "Nie możesz jeszcze rozpocząć kursu w tej kategorii.",
        "invalid_instructor": "Wybrany instruktor nie jest dostępny dla tego kursu.",
        "invalid_extras": "Wybrane dodatki nie są dostępne dla tego kursu.",
        "payment_failed": "Płatność została odrzucona.",
    }

    def validate(self, attrs):
        request = self.context["request"]
        offer = self.context["offer"]

        if not attrs.get("acceptedTerms") or not attrs.get("acceptedPolicy"):
            raise serializers.ValidationError(self.error_messages["terms_required"])

        eligibility = build_eligibility(
            offer.category,
            request.user.birth_date,
            today=timezone.localdate(),
        )
        if not eligibility["canStartCourse"]:
            raise serializers.ValidationError(
                format_enrollment_eligibility_error(eligibility)
            )

        selected_instructor_uuid = attrs.get("selectedInstructorUuid")
        instructor = None
        if selected_instructor_uuid:
            instructor = offer.school.instructors.filter(
                uuid=selected_instructor_uuid,
                is_active=True,
            ).first()
            if not instructor or offer.category.code not in (
                instructor.categories or []
            ):
                raise serializers.ValidationError(
                    {
                        "selectedInstructorUuid": self.error_messages[
                            "invalid_instructor"
                        ]
                    }
                )

        selected_extra_uuids = attrs.get("selectedExtraUuids") or []
        unique_extra_uuids = []
        seen_extra_uuids = set()
        for extra_uuid in selected_extra_uuids:
            extra_uuid_text = str(extra_uuid)
            if extra_uuid_text in seen_extra_uuids:
                continue
            seen_extra_uuids.add(extra_uuid_text)
            unique_extra_uuids.append(extra_uuid_text)

        extras = []
        if unique_extra_uuids:
            active_extras = offer.extras.filter(
                is_active=True,
                uuid__in=unique_extra_uuids,
            )
            extras_by_uuid = {str(extra.uuid): extra for extra in active_extras}
            extras = [extras_by_uuid.get(uuid_text) for uuid_text in unique_extra_uuids]
            if any(extra is None for extra in extras):
                raise serializers.ValidationError(
                    {"selectedExtraUuids": self.error_messages["invalid_extras"]}
                )

        attrs["instructor"] = instructor
        extras_total = sum(extra.price for extra in extras)

        attrs["extras"] = extras
        attrs["extrasTotal"] = extras_total
        attrs["selectedExtraUuids"] = unique_extra_uuids
        attrs["totalPrice"] = offer.base_price + extras_total
        return attrs

    def create(self, validated_data):
        request = self.context["request"]
        offer = self.context["offer"]
        instructor = validated_data.get("instructor")
        payment_scenario = normalize_payment_scenario(
            validated_data.get("paymentScenario"),
        )
        total_price = validated_data["totalPrice"]

        payment = create_course_enrollment_payment(
            user=request.user,
            course_offer=offer,
            amount=total_price,
            scenario=payment_scenario,
        )

        if payment.status == CoursePaymentStatus.FAILED:
            raise serializers.ValidationError(
                {"payment": self.error_messages["payment_failed"]}
            )

        enrollment = CourseEnrollment.objects.create(
            user=request.user,
            school=offer.school,
            course_offer=offer,
            category=offer.category.code,
            course_label=offer.display_name,
            status=CourseEnrollmentStatus.ACTIVE,
            instructor_name=instructor.name if instructor else "",
            selected_extra_uuids=validated_data.get("selectedExtraUuids", []),
            total_price=total_price,
            started_at=timezone.localdate(),
            theory_required=offer.theory_hours,
            practice_required=offer.practice_hours,
        )
        payment.enrollment = enrollment
        payment.save(update_fields=["enrollment"])
        sync_required_course_documents(enrollment)

        return enrollment

    def to_representation(self, enrollment):
        payment = getattr(enrollment, "payment", None)
        return {
            "enrollment": CourseEnrollmentSerializer(enrollment).data,
            "totalPrice": enrollment.total_price,
            "payment": {
                "status": payment.status if payment else None,
                "providerReference": payment.provider_reference if payment else "",
            },
        }


class InstructorAffiliationSerializer(serializers.ModelSerializer):
    uuid = serializers.UUIDField(source="school.uuid")
    name = serializers.CharField(source="school.name")
    city = serializers.CharField(source="school.city")
    activeStudents = serializers.IntegerField(source="active_students_count")
    nextLessonAt = serializers.DateTimeField(source="next_lesson_at", allow_null=True)
    permissions = serializers.SerializerMethodField()

    class Meta:
        model = SchoolStaffMembership
        fields = (
            "uuid",
            "name",
            "city",
            "categories",
            "activeStudents",
            "nextLessonAt",
            "permissions",
        )

    def get_permissions(self, membership):
        return [
            label
            for key, label in WORK_PERMISSION_LABELS.items()
            if has_school_permission(membership, key)
        ]


class UserConnectionsSerializer(serializers.Serializer):
    studentCourses = CourseEnrollmentSerializer(many=True)
    instructorAffiliations = InstructorAffiliationSerializer(many=True)
