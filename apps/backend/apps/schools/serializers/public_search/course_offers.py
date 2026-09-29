from drf_spectacular.utils import extend_schema_field
from rest_framework import serializers

from apps.licensing.services import get_first_aid_required_hours
from apps.payments.seller_accounts import school_can_accept_payments

from ...models import SchoolCourseOffer, SchoolServicePurchaseContext
from ...selectors.course_offers import get_seats_left
from .common import build_public_offer_requirements
from .list import (
    PublicCourseTheoryOptionSerializer,
    PublicCourseVariantPreviewSerializer,
)
from .services import PublicSchoolServiceSerializer, public_service_matches_category


class PublicCourseOfferDetailSerializer(serializers.ModelSerializer):
    name = serializers.CharField(source="display_name")
    category = serializers.CharField(source="category.code")
    theoryHours = serializers.IntegerField(source="theory_hours")
    practiceHours = serializers.IntegerField(source="practice_hours")
    # The legal first aid minimum baked into theoryHours, so a buyer sees the
    # breakdown before paying rather than on a post-purchase progress bar.
    firstAidHours = serializers.SerializerMethodField()
    price = serializers.IntegerField(source="base_price")
    schoolUuid = serializers.UUIDField(source="school.uuid")
    serviceAddons = serializers.SerializerMethodField()
    variants = serializers.SerializerMethodField()
    theoryOptions = serializers.SerializerMethodField()
    requirements = serializers.SerializerMethodField()
    # `null` means the school never stated a capacity; the checkout
    # says nothing rather than inventing a number.
    seatsLeft = serializers.SerializerMethodField()
    # Whether the school can take money at all, read by the offer page to gate
    # the payment action: the enrollment call alone told a visitor only after
    # they had configured the whole checkout.
    schoolAcceptsPayments = serializers.SerializerMethodField()

    class Meta:
        model = SchoolCourseOffer
        fields = (
            "uuid",
            "name",
            "category",
            "theoryHours",
            "practiceHours",
            "firstAidHours",
            "price",
            "schoolUuid",
            "variants",
            "theoryOptions",
            "serviceAddons",
            "requirements",
            "seatsLeft",
            "schoolAcceptsPayments",
        )

    def get_seatsLeft(self, offer) -> int | None:
        return get_seats_left(offer)

    def get_firstAidHours(self, offer) -> int:
        return get_first_aid_required_hours(offer.category.code)

    def get_schoolAcceptsPayments(self, offer) -> bool:
        return school_can_accept_payments(offer.school)

    @extend_schema_field(PublicSchoolServiceSerializer(many=True))
    def get_serviceAddons(self, offer):
        services = getattr(
            offer.school,
            "prefetched_public_course_addon_services",
            None,
        )
        if services is None:
            services = (
                offer.school.services.filter(
                    is_active=True,
                    available_as_course_addon=True,
                )
                .prefetch_related("categories")
                .order_by("sort_order", "name")
            )

        matching_services = [
            service
            for service in services
            if public_service_matches_category(service, offer.category.code)
        ]
        return PublicSchoolServiceSerializer(
            matching_services,
            many=True,
            context={
                **self.context,
                "purchase_context": SchoolServicePurchaseContext.COURSE_ADDON,
            },
        ).data

    @extend_schema_field(PublicCourseVariantPreviewSerializer(many=True))
    def get_variants(self, offer):
        variants = offer.variants.filter(is_active=True, accepts_enrollments=True)
        return PublicCourseVariantPreviewSerializer(variants, many=True).data

    @extend_schema_field(PublicCourseTheoryOptionSerializer(many=True))
    def get_theoryOptions(self, offer):
        options = offer.theory_options.filter(is_active=True)
        return PublicCourseTheoryOptionSerializer(options, many=True).data

    @extend_schema_field(serializers.DictField())
    def get_requirements(self, offer):
        return build_public_offer_requirements(self, offer)


__all__ = [
    "PublicCourseOfferDetailSerializer",
    "PublicCourseTheoryOptionSerializer",
    "PublicSchoolServiceSerializer",
]
