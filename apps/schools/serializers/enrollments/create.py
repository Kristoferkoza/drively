from apps.payments.checkouts import (
    create_course_enrollment_checkout,
    normalize_payment_scenario,
)
from apps.payments.choices import PaymentScenario

from ...models import CoursePayment
from ...services.readiness import sync_required_course_documents
from ..common import (
    CourseEnrollment,
    CourseEnrollmentStatus,
    CoursePaymentStatus,
    build_eligibility,
    serializers,
    timezone,
)
from .common import format_enrollment_eligibility_error
from .read import CourseEnrollmentSerializer


class CourseEnrollmentCreateSerializer(serializers.Serializer):
    selectedInstructorUuid = serializers.UUIDField(required=False, allow_null=True)
    selectedExtraUuids = serializers.ListField(
        child=serializers.UUIDField(),
        required=False,
        allow_empty=True,
    )
    selectedVariantUuid = serializers.UUIDField(required=False, allow_null=True)
    acceptedTerms = serializers.BooleanField(write_only=True)
    acceptedPolicy = serializers.BooleanField(write_only=True)
    paymentScenario = serializers.ChoiceField(
        choices=(
            (PaymentScenario.SUCCESS, PaymentScenario.SUCCESS.label),
            (PaymentScenario.FAILURE, PaymentScenario.FAILURE.label),
        ),
        default=PaymentScenario.SUCCESS.value,
        required=False,
        write_only=True,
    )
    promotionCode = serializers.CharField(
        max_length=40,
        required=False,
        allow_blank=True,
        trim_whitespace=True,
        write_only=True,
    )

    default_error_messages = {
        "terms_required": "Zaakceptuj regulamin i politykę zwrotów, aby zapisać się na kurs.",
        "not_eligible": "Nie możesz jeszcze rozpocząć kursu w tej kategorii.",
        "invalid_instructor": "Wybrany instruktor nie jest dostępny dla tego kursu.",
        "invalid_variant": "Wybrany wariant kursu nie jest dostępny.",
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

        selected_variant_uuid = attrs.get("selectedVariantUuid")
        variant = None
        if selected_variant_uuid:
            variant = offer.variants.filter(
                uuid=selected_variant_uuid,
                is_active=True,
                accepts_enrollments=True,
            ).first()
            if variant is None:
                raise serializers.ValidationError(
                    {"selectedVariantUuid": self.error_messages["invalid_variant"]}
                )
        else:
            variant = (
                offer.variants.filter(is_active=True, accepts_enrollments=True)
                .order_by("-is_default", "sort_order", "price", "name")
                .first()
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
        attrs["variant"] = variant
        extras_total = sum(extra.price for extra in extras)
        base_price = variant.price if variant else offer.base_price

        attrs["extras"] = extras
        attrs["extrasTotal"] = extras_total
        attrs["selectedExtraUuids"] = unique_extra_uuids
        attrs["totalPrice"] = base_price + extras_total
        return attrs

    def create(self, validated_data):
        request = self.context["request"]
        offer = self.context["offer"]
        instructor = validated_data.get("instructor")
        variant = validated_data.get("variant")
        payment_scenario = normalize_payment_scenario(
            validated_data.get("paymentScenario"),
        )
        total_price = validated_data["totalPrice"]

        checkout = create_course_enrollment_checkout(
            user=request.user,
            course_offer=offer,
            amount=total_price,
            scenario=payment_scenario,
            promotion_code=validated_data.get("promotionCode", ""),
        ).session
        payment = CoursePayment.objects.create(
            user=request.user,
            course_offer=offer,
            amount=checkout.amount,
            provider=checkout.provider,
            provider_reference=checkout.provider_reference,
            status=checkout.status,
            failure_reason=checkout.failure_reason,
            paid_at=checkout.completed_at,
        )

        if payment.status == CoursePaymentStatus.FAILED:
            raise serializers.ValidationError(
                {"payment": self.error_messages["payment_failed"]}
            )

        course_label = offer.display_name
        if variant:
            course_label = f"{offer.display_name} · {variant.name}"

        enrollment = CourseEnrollment.objects.create(
            user=request.user,
            school=offer.school,
            course_offer=offer,
            course_variant=variant,
            category=offer.category.code,
            course_label=course_label,
            status=CourseEnrollmentStatus.ACTIVE,
            instructor_name=instructor.name if instructor else "",
            selected_extra_uuids=validated_data.get("selectedExtraUuids", []),
            total_price=total_price,
            started_at=timezone.localdate(),
            theory_required=variant.theory_hours if variant else offer.theory_hours,
            practice_required=(
                variant.practice_hours if variant else offer.practice_hours
            ),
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


__all__ = ["CourseEnrollmentCreateSerializer"]
