from django.db import transaction
from django.utils import timezone
from rest_framework import serializers

from apps.common.db_scope import public_scope, set_current_user
from apps.licensing.services import build_eligibility, get_first_aid_required_hours
from apps.payments.checkouts import (
    create_course_enrollment_checkout,
    normalize_payment_scenario,
)
from apps.payments.choices import PaymentCheckoutConsentType, PaymentScenario
from apps.payments.consents import (
    get_checkout_request_ip_address,
    get_checkout_request_user_agent,
)
from apps.payments.exceptions import PaymentCheckoutError

from ...models import (
    CourseEnrollment,
    CourseEnrollmentSource,
    CourseEnrollmentStatus,
    CoursePayment,
    CoursePaymentStatus,
    CourseTheoryMode,
    SchoolCourseOffer,
    SchoolCourseTheoryOption,
    SchoolService,
    SchoolServicePurchaseContext,
    SchoolStaffMembershipStatus,
)
from ...presenters.users import get_user_display_name
from ...selectors.course_offers import count_taken_seats
from ...services.branches import ensure_default_branch, resolve_membership_home_branch
from ...services.readiness import sync_required_course_documents
from .common import format_enrollment_eligibility_error
from .read import CourseEnrollmentSerializer


class CourseEnrollmentSelectedServiceAddonSerializer(serializers.Serializer):
    uuid = serializers.UUIDField()
    quantity = serializers.IntegerField(min_value=1, max_value=100)


class CourseEnrollmentCreateSerializer(serializers.Serializer):
    selectedInstructorUuid = serializers.UUIDField(required=False, allow_null=True)
    selectedServiceAddons = CourseEnrollmentSelectedServiceAddonSerializer(
        many=True,
        required=False,
        allow_empty=True,
    )
    selectedVariantUuid = serializers.UUIDField(required=False, allow_null=True)
    selectedTheoryMode = serializers.ChoiceField(
        choices=CourseTheoryMode.choices,
        required=False,
        allow_blank=True,
        allow_null=True,
    )
    acceptedTerms = serializers.BooleanField(write_only=True)
    acceptedPolicy = serializers.BooleanField(write_only=True)
    acceptedServiceStart = serializers.BooleanField(write_only=True)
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
        "terms_required": (
            "Zaakceptuj regulamin, politykę zwrotów i zgodę na rozpoczęcie "
            "kursu przed upływem terminu odstąpienia, aby zapisać się na kurs."
        ),
        "not_eligible": "Nie możesz jeszcze rozpocząć kursu w tej kategorii.",
        "invalid_instructor": "Wybrany instruktor nie jest dostępny dla tego kursu.",
        "invalid_variant": "Wybrany wariant kursu nie jest dostępny.",
        "invalid_theory_mode": "Wybrany sposób realizacji teorii nie jest dostępny dla tego kursu.",
        "invalid_service_addons": "Wybrane usługi dodatkowe nie są dostępne dla tego kursu.",
        "invalid_service_addon_quantity": "Wybrana ilość usługi dodatkowej nie mieści się w dozwolonym zakresie.",
        "payment_failed": "Płatność została odrzucona.",
        "no_seats_left": (
            "W tej ofercie nie ma już wolnych miejsc. "
            "Zapytaj szkołę o najbliższy termin - nie pobraliśmy żadnej opłaty."
        ),
    }

    def validate(self, attrs):
        request = self.context["request"]
        offer = self.context["offer"]

        if (
            not attrs.get("acceptedTerms")
            or not attrs.get("acceptedPolicy")
            or not attrs.get("acceptedServiceStart")
        ):
            raise serializers.ValidationError(self.error_messages["terms_required"])

        eligibility = build_eligibility(
            offer.category,
            request.user.birth_date,
            today=timezone.localdate(),
        )
        if not eligibility["canStartCourse"]:
            raise serializers.ValidationError(format_enrollment_eligibility_error(eligibility))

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
            # The buyer has no membership and no enrollment yet, so under the
            # tenant floor this reads another school's staff rows. It is the
            # instructor list the school publishes with the offer, which is why
            # it is public_scope and not a filter that could be tightened.
            with public_scope():
                instructor = (
                    offer.school.staff_memberships.filter(
                        permissions__canTeachLessons=True,
                        status=SchoolStaffMembershipStatus.ACTIVE,
                        user__uuid=selected_instructor_uuid,
                    )
                    .select_related("user")
                    .first()
                )
            if not instructor or offer.category.code not in (instructor.categories or []):
                raise serializers.ValidationError(
                    {"selectedInstructorUuid": self.error_messages["invalid_instructor"]}
                )

        selected_theory_option = self._resolve_selected_theory_option(
            offer,
            theory_hours=variant.theory_hours if variant else offer.theory_hours,
            selected_mode=attrs.get("selectedTheoryMode") or "",
        )

        selected_service_addons = self._build_selected_service_addons(
            offer,
            attrs.get("selectedServiceAddons") or [],
        )
        service_addons_total = sum(addon["totalPrice"] for addon in selected_service_addons)
        base_price = variant.price if variant else offer.base_price
        course_base_price = base_price + selected_theory_option["priceDelta"]
        if course_base_price < 0:
            raise serializers.ValidationError(
                {"selectedTheoryMode": self.error_messages["invalid_theory_mode"]}
            )

        attrs["instructor"] = instructor
        attrs["variant"] = variant
        attrs["selectedTheoryOption"] = selected_theory_option
        attrs["courseBasePrice"] = course_base_price
        attrs["selectedServiceAddons"] = selected_service_addons
        attrs["serviceAddonsTotal"] = service_addons_total
        attrs["totalPrice"] = course_base_price + service_addons_total
        return attrs

    def _resolve_selected_theory_option(
        self,
        offer,
        *,
        theory_hours: int,
        selected_mode: str,
    ) -> dict:
        if theory_hours <= 0:
            if selected_mode and selected_mode != CourseTheoryMode.NONE:
                raise serializers.ValidationError(
                    {"selectedTheoryMode": self.error_messages["invalid_theory_mode"]}
                )
            return {
                "uuid": "",
                "mode": CourseTheoryMode.NONE,
                "name": CourseTheoryMode.NONE.label,
                "description": "Ten wariant nie obejmuje zajęć teoretycznych.",
                "priceDelta": 0,
            }

        if selected_mode == CourseTheoryMode.NONE:
            raise serializers.ValidationError(
                {"selectedTheoryMode": self.error_messages["invalid_theory_mode"]}
            )

        options = list(
            SchoolCourseTheoryOption.objects.filter(
                course_offer=offer,
                is_active=True,
            )
            .exclude(mode=CourseTheoryMode.NONE)
            .order_by("-is_default", "sort_order", "name")
        )
        selected_option = None
        if selected_mode:
            selected_option = next(
                (option for option in options if option.mode == selected_mode),
                None,
            )
            if selected_option is None:
                raise serializers.ValidationError(
                    {"selectedTheoryMode": self.error_messages["invalid_theory_mode"]}
                )
        elif options:
            selected_option = options[0]

        if selected_option is None:
            return {
                "uuid": "",
                "mode": CourseTheoryMode.ONLINE,
                "name": CourseTheoryMode.ONLINE.label,
                "description": "Teoria realizowana zdalnie.",
                "priceDelta": 0,
            }

        return {
            "uuid": str(selected_option.uuid),
            "mode": selected_option.mode,
            "name": selected_option.name,
            "description": selected_option.description,
            "priceDelta": selected_option.price_delta,
        }

    @staticmethod
    def _is_valid_quantity(extra, quantity: int) -> bool:
        return extra.min_quantity <= quantity <= extra.max_quantity

    def _build_selected_service_addons(self, offer, selected_addons_data):
        if not selected_addons_data:
            return []

        selected_addon_ids = [str(item["uuid"]) for item in selected_addons_data]
        if len(selected_addon_ids) != len(set(selected_addon_ids)):
            raise serializers.ValidationError(
                {"selectedServiceAddons": self.error_messages["invalid_service_addons"]}
            )

        active_services = (
            SchoolService.objects.filter(
                school=offer.school,
                is_active=True,
                available_as_course_addon=True,
                uuid__in=selected_addon_ids,
            )
            .prefetch_related("categories")
            .order_by("sort_order", "name")
        )
        services_by_uuid = {str(service.uuid): service for service in active_services}
        if set(services_by_uuid) != set(selected_addon_ids):
            raise serializers.ValidationError(
                {"selectedServiceAddons": self.error_messages["invalid_service_addons"]}
            )

        selected_addons = []
        for item in selected_addons_data:
            uuid_text = str(item["uuid"])
            quantity = item["quantity"]
            service = services_by_uuid[uuid_text]
            if not self._service_matches_offer_category(service, offer):
                raise serializers.ValidationError(
                    {"selectedServiceAddons": self.error_messages["invalid_service_addons"]}
                )
            if not self._is_valid_quantity(service, quantity):
                raise serializers.ValidationError(
                    {"selectedServiceAddons": self.error_messages["invalid_service_addon_quantity"]}
                )
            unit_price = service.get_unit_price_for_quantity(
                quantity,
                purchase_context=SchoolServicePurchaseContext.COURSE_ADDON,
            )
            selected_addons.append(
                {
                    "uuid": uuid_text,
                    "sourceType": "school_service",
                    "name": service.name,
                    "serviceType": service.service_type,
                    "fulfillmentType": service.fulfillment_type,
                    "quantity": quantity,
                    "unitLabel": service.unit_label,
                    "unitPrice": unit_price,
                    "totalPrice": unit_price * quantity,
                    "purchaseContext": SchoolServicePurchaseContext.COURSE_ADDON,
                }
            )
        return selected_addons

    @staticmethod
    def _service_matches_offer_category(service, offer) -> bool:
        category_codes = {category.code for category in service.categories.all()}
        return not category_codes or offer.category.code in category_codes

    def create(self, validated_data):
        request = self.context["request"]
        offer = self.context["offer"]
        # Signing up is the one student path that neither reads nor writes
        # through get_user_course_enrollments, so the scope is declared here
        # (L26-SEC-09). Before the guard below, not before the insert further
        # down: a guard that cannot see the existing course lets the second
        # submit through to the unique constraint, turning a sentence the
        # student can act on into a 500. The insert needs it too, because
        # WITH CHECK refuses a row the session cannot claim.
        set_current_user(request.user.pk)
        # Checked before anything is charged. The unique constraint on the model
        # settles the race between two simultaneous submits; this is what turns
        # the ordinary case - a slow response and a second click - into a
        # sentence the student can act on instead of a second charge.
        if CourseEnrollment.objects.filter(
            user=request.user,
            course_offer=offer,
            status=CourseEnrollmentStatus.ACTIVE,
        ).exists():
            raise serializers.ValidationError(
                {
                    "detail": (
                        "Masz już aktywny kurs w tej ofercie. "
                        "Sprawdź go w „Moje kursy”, nie pobraliśmy drugiej opłaty."
                    )
                }
            )
        instructor = validated_data.get("instructor")
        variant = validated_data.get("variant")
        payment_scenario = normalize_payment_scenario(
            validated_data.get("paymentScenario"),
        )
        total_price = validated_data["totalPrice"]

        selected_theory_option = validated_data["selectedTheoryOption"]
        course_label = offer.display_name
        if variant:
            course_label = f"{offer.display_name} · {variant.name}"

        # The successful charge and the enrollment it pays for must commit as a
        # single unit: if enrollment creation (or document sync) fails after a
        # successful payment, the charge has to roll back too, so a student is
        # never billed for a course they did not receive. A *failed* payment is
        # the opposite case, its record is committed for audit and we raise
        # outside the transaction so the rollback does not erase it.
        with transaction.atomic():
            # The seat is claimed inside the same transaction as the charge and
            # behind a lock on the offer row (L26-MKT-04). Two people buying the
            # last seat at the same moment therefore serialise here: the second
            # one is refused before the payment provider is called, not
            # refunded afterwards. This is why the offer does not need a hold
            # with a TTL - the seat is never reserved without money.
            locked_offer = SchoolCourseOffer.objects.select_for_update().filter(pk=offer.pk).first()
            if locked_offer is not None and locked_offer.seat_capacity is not None:
                if count_taken_seats(locked_offer) >= locked_offer.seat_capacity:
                    raise serializers.ValidationError(
                        {"detail": self.error_messages["no_seats_left"]}
                    )

            try:
                checkout = create_course_enrollment_checkout(
                    user=request.user,
                    course_offer=offer,
                    amount=total_price,
                    scenario=payment_scenario,
                    promotion_code=validated_data.get("promotionCode", ""),
                    source_label=course_label,
                    course_variant=variant,
                    course_base_amount=validated_data.get("courseBasePrice", total_price),
                    service_addons=validated_data.get("selectedServiceAddons", []),
                    theory_option=selected_theory_option,
                    # `validate()` already refused the request unless all three
                    # boxes were checked, so the accepted set below is exactly
                    # the required one. `require_consents=True` still asks the
                    # payments layer to enforce it, the same defense-in-depth
                    # material and subscription checkouts already rely on, and
                    # is what actually turns the request into a stored
                    # PaymentCheckoutConsent row (QA-PRAWO-002).
                    accepted_consents=[
                        PaymentCheckoutConsentType.TERMS_AND_CONDITIONS,
                        PaymentCheckoutConsentType.REFUND_POLICY,
                        PaymentCheckoutConsentType.DIGITAL_CONTENT_ACCESS,
                    ],
                    consent_ip_address=get_checkout_request_ip_address(request),
                    consent_user_agent=get_checkout_request_user_agent(request),
                    require_consents=True,
                ).session
            except PaymentCheckoutError as exc:
                raise serializers.ValidationError({"nonFieldErrors": [str(exc)]}) from exc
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

            payment_failed = payment.status == CoursePaymentStatus.FAILED
            if not payment_failed:
                # QA-WEB-086: the advertised theory total (e.g. 30h for cat. B)
                # already includes first aid in the regulation's own accounting
                # (§ 9 ust. 1 pkt 1: 26h of lectures + 4h of first aid), so first
                # aid hours are carved out of the offer's theory total rather
                # than added on top of it. That keeps
                # theory_required + first_aid_required equal to the number the
                # buyer actually saw before paying.
                total_theory_hours = variant.theory_hours if variant else offer.theory_hours
                first_aid_required = get_first_aid_required_hours(offer.category.code)
                enrollment = CourseEnrollment.objects.create(
                    user=request.user,
                    school=offer.school,
                    course_offer=offer,
                    course_variant=variant,
                    category=offer.category.code,
                    course_label=course_label,
                    status=CourseEnrollmentStatus.ACTIVE,
                    # The only path that reaches here is the paid Drively
                    # checkout, so this enrollment is a marketplace match.
                    source=CourseEnrollmentSource.MARKETPLACE,
                    # Nobody from the school acts here, so the preferred
                    # instructor is the one person in this record who works out
                    # of somewhere; without one the school's default branch is
                    # the only honest answer. Leaving it null hid a learner who
                    # had just paid from every branch-scoped office member.
                    branch=(
                        resolve_membership_home_branch(instructor)
                        if instructor
                        else ensure_default_branch(offer.school)
                    ),
                    preferred_instructor=instructor,
                    preferred_instructor_name=(
                        get_user_display_name(instructor.user) if instructor else ""
                    ),
                    selected_service_addons=validated_data.get("selectedServiceAddons", []),
                    theory_mode=selected_theory_option["mode"],
                    theory_mode_label=selected_theory_option["name"],
                    theory_price_delta=selected_theory_option["priceDelta"],
                    total_price=total_price,
                    started_at=timezone.localdate(),
                    theory_required=max(total_theory_hours - first_aid_required, 0),
                    first_aid_required=first_aid_required,
                    practice_required=(variant.practice_hours if variant else offer.practice_hours),
                )
                payment.enrollment = enrollment
                payment.save(update_fields=["enrollment"])
                sync_required_course_documents(enrollment)

        if payment_failed:
            raise serializers.ValidationError({"payment": self.error_messages["payment_failed"]})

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


__all__ = [
    "CourseEnrollmentCreateSerializer",
    "CourseEnrollmentSelectedServiceAddonSerializer",
]
