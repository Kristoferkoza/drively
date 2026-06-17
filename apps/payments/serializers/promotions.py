from rest_framework import serializers

from apps.driver_zone.choices import (
    DriverZoneMaterialPriceType,
    DriverZonePostKind,
    DriverZonePostStatus,
)
from apps.driver_zone.models import DriverZonePost
from apps.schools.models import SchoolCourseOffer

from ..checkouts import (
    resolve_school_service_checkout_bundle_details,
    resolve_school_service_checkout_details,
)
from ..constants import (
    COURSE_ENROLLMENT_PRODUCT_CODE,
    DRIVER_ZONE_MATERIAL_PRODUCT_CODE,
    SCHOOL_SERVICE_PRODUCT_CODE,
)
from ..exceptions import PaymentCheckoutError
from ..promotions import (
    preview_promotion_code_for_dynamic_checkout,
    preview_promotion_code_for_price,
    preview_standalone_promotion_code,
    redeem_standalone_promotion_code,
)


class PaymentPromotionCodeRedeemSerializer(serializers.Serializer):
    code = serializers.CharField(max_length=40, trim_whitespace=True)

    def save(self, **kwargs):
        request = self.context["request"]
        try:
            return redeem_standalone_promotion_code(
                user=request.user,
                raw_code=self.validated_data["code"],
            )
        except PaymentCheckoutError as exc:
            raise serializers.ValidationError({"nonFieldErrors": [str(exc)]}) from exc


class PaymentPromotionCodeRestrictionsSerializer(serializers.Serializer):
    minimumAmount = serializers.IntegerField()
    startsAt = serializers.CharField(allow_null=True)
    endsAt = serializers.CharField(allow_null=True)
    maxRedemptions = serializers.IntegerField(allow_null=True)
    maxRedemptionsPerUser = serializers.IntegerField()
    appliesToProductType = serializers.CharField(allow_blank=True)
    appliesToProductCode = serializers.CharField(allow_blank=True)
    appliesToProductName = serializers.CharField(allow_blank=True)
    appliesToPriceCode = serializers.CharField(allow_blank=True)
    appliesToPriceLabel = serializers.CharField(allow_blank=True)
    sourceType = serializers.CharField(allow_blank=True)
    sourceId = serializers.CharField(allow_blank=True)

class PaymentPromotionCodePreviewResponseSerializer(serializers.Serializer):
    code = serializers.CharField()
    name = serializers.CharField()
    discountType = serializers.CharField()
    discountPercent = serializers.CharField()
    configuredDiscountAmount = serializers.IntegerField()
    originalAmount = serializers.IntegerField()
    discountAmount = serializers.IntegerField()
    finalAmount = serializers.IntegerField()
    currency = serializers.CharField()
    requiresPurchase = serializers.BooleanField()
    bonusEntitlementCode = serializers.CharField(allow_blank=True)
    bonusEntitlementLabel = serializers.CharField(allow_blank=True)
    bonusDurationDays = serializers.IntegerField(allow_null=True)
    productCode = serializers.CharField(allow_blank=True)
    productName = serializers.CharField(allow_blank=True)
    productType = serializers.CharField(allow_blank=True)
    priceCode = serializers.CharField(allow_blank=True)
    priceLabel = serializers.CharField(allow_blank=True)
    sourceType = serializers.CharField(allow_blank=True)
    sourceId = serializers.CharField(allow_blank=True)
    sourceLabel = serializers.CharField(allow_blank=True)
    restrictions = PaymentPromotionCodeRestrictionsSerializer()


class PaymentPromotionCodeSchoolServiceItemSerializer(serializers.Serializer):
    serviceUuid = serializers.UUIDField()
    quantity = serializers.IntegerField(min_value=1, max_value=100, default=1)


class PaymentPromotionCodePreviewSerializer(serializers.Serializer):
    default_error_messages = {
        "missing_source": "Podaj produkt, materiał albo samodzielny kod do sprawdzenia.",
        "invalid_source_type": "Nieobsługiwany typ źródła płatności.",
        "invalid_material": "Materiał edukacyjny nie jest dostępny do zakupu przez Drively.",
        "invalid_course": "Kurs nie jest dostępny do zakupu przez Drively.",
        "invalid_school_service": "Usługa szkoły nie jest dostępna do zakupu przez Drively.",
        "missing_amount": "Podaj kwotę kursu do sprawdzenia kodu promocyjnego.",
    }

    code = serializers.CharField(max_length=40, trim_whitespace=True)
    priceCode = serializers.CharField(required=False, allow_blank=True)
    sourceType = serializers.CharField(required=False, allow_blank=True)
    sourceUuid = serializers.UUIDField(required=False)
    amount = serializers.IntegerField(required=False, min_value=0)
    quantity = serializers.IntegerField(
        required=False,
        min_value=1,
        max_value=100,
        default=1,
    )
    schoolServiceItems = PaymentPromotionCodeSchoolServiceItemSerializer(
        many=True,
        required=False,
    )

    def save(self, **kwargs):
        request = self.context["request"]
        raw_code = self.validated_data["code"]
        price_code = self.validated_data.get("priceCode", "")
        source_type = self.validated_data.get("sourceType", "")
        source_uuid = self.validated_data.get("sourceUuid")

        try:
            if price_code:
                return preview_promotion_code_for_price(
                    user=request.user,
                    raw_code=raw_code,
                    price_code=price_code,
                ).payload

            if source_type or source_uuid:
                if source_type == "course_enrollment":
                    if source_uuid is None:
                        raise serializers.ValidationError(
                            {"sourceUuid": [self.error_messages["missing_source"]]}
                        )
                    amount = self.validated_data.get("amount")
                    if amount is None:
                        raise serializers.ValidationError(
                            {"amount": [self.error_messages["missing_amount"]]}
                        )
                    course_offer = SchoolCourseOffer.objects.filter(uuid=source_uuid).first()
                    if course_offer is None:
                        raise serializers.ValidationError(
                            {"sourceUuid": [self.error_messages["invalid_course"]]}
                        )
                    return preview_promotion_code_for_dynamic_checkout(
                        user=request.user,
                        raw_code=raw_code,
                        product_code=COURSE_ENROLLMENT_PRODUCT_CODE,
                        amount=amount,
                        currency="PLN",
                        source_type="course_enrollment",
                        source_id=str(course_offer.uuid),
                        source_label=course_offer.display_name,
                    ).payload

                if source_type == "school_service":
                    service_items = self.validated_data.get("schoolServiceItems") or []
                    if source_uuid is None and not service_items:
                        raise serializers.ValidationError(
                            {"sourceUuid": [self.error_messages["missing_source"]]}
                        )
                    if service_items:
                        details = resolve_school_service_checkout_bundle_details(
                            user=request.user,
                            service_items=service_items,
                        )
                        source_id = (
                            str(details.items[0].service.uuid)
                            if len(details.items) == 1
                            else str(details.school.uuid)
                        )
                    else:
                        details = resolve_school_service_checkout_details(
                            user=request.user,
                            service_uuid=source_uuid,
                            quantity=self.validated_data.get("quantity", 1),
                        )
                        source_id = str(details.service.uuid)
                    return preview_promotion_code_for_dynamic_checkout(
                        user=request.user,
                        raw_code=raw_code,
                        product_code=SCHOOL_SERVICE_PRODUCT_CODE,
                        amount=details.total_amount,
                        currency="PLN",
                        source_type="school_service",
                        source_id=source_id,
                        source_label=details.source_label,
                    ).payload

                if source_type != "driver_zone_material":
                    raise serializers.ValidationError(
                        {"sourceType": [self.error_messages["invalid_source_type"]]}
                    )
                if source_uuid is None:
                    raise serializers.ValidationError(
                        {"sourceUuid": [self.error_messages["missing_source"]]}
                    )
                post = (
                    DriverZonePost.objects.filter(
                        uuid=source_uuid,
                        kind=DriverZonePostKind.EDUCATIONAL_MATERIAL,
                        status=DriverZonePostStatus.PUBLISHED,
                        price_type__in=(
                            DriverZoneMaterialPriceType.PAID,
                            DriverZoneMaterialPriceType.FREEMIUM,
                        ),
                        is_drively_intermediated=True,
                    )
                    .first()
                )
                if not post or not post.price_amount:
                    raise serializers.ValidationError(
                        {"sourceUuid": [self.error_messages["invalid_material"]]}
                    )
                return preview_promotion_code_for_dynamic_checkout(
                    user=request.user,
                    raw_code=raw_code,
                    product_code=DRIVER_ZONE_MATERIAL_PRODUCT_CODE,
                    amount=int(post.price_amount),
                    currency="PLN",
                    source_type="driver_zone_material",
                    source_id=str(post.uuid),
                    source_label=post.title,
                ).payload

            return preview_standalone_promotion_code(
                user=request.user,
                raw_code=raw_code,
            ).payload
        except PaymentCheckoutError as exc:
            raise serializers.ValidationError({"nonFieldErrors": [str(exc)]}) from exc
