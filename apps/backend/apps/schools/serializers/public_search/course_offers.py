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
    # QA-WEB-086. The legal first aid minimum baked into theoryHours (e.g. 4 of
    # the 30 hours advertised for cat. B), so a buyer can see the breakdown
    # before paying instead of meeting it for the first time on a post-purchase
    # progress bar.
    firstAidHours = serializers.SerializerMethodField()
    price = serializers.IntegerField(source="base_price")
    schoolUuid = serializers.UUIDField(source="school.uuid")
    serviceAddons = serializers.SerializerMethodField()
    variants = serializers.SerializerMethodField()
    theoryOptions = serializers.SerializerMethodField()
    instructors = serializers.SerializerMethodField()
    requirements = serializers.SerializerMethodField()
    # L26-MKT-04. `null` means the school never stated a capacity; the checkout
    # says nothing rather than inventing a number.
    seatsLeft = serializers.SerializerMethodField()
    # QA-WEB-083. The seller-account-active check used to live only inside the
    # enrollment call, so a visitor could configure a whole checkout for a
    # school that cannot take money and only learn that after the last click.
    # The offer page reads this to gate the "Przejdź do płatności" action
    # before that point.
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
            "instructors",
            "requirements",
            "seatsLeft",
            "schoolAcceptsPayments",
        )

    def get_seatsLeft(self, offer):
        return get_seats_left(offer)

    def get_firstAidHours(self, offer):
        return get_first_aid_required_hours(offer.category.code)

    def get_schoolAcceptsPayments(self, offer):
        return school_can_accept_payments(offer.school)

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

    def get_variants(self, offer):
        variants = offer.variants.filter(is_active=True, accepts_enrollments=True)
        return PublicCourseVariantPreviewSerializer(variants, many=True).data

    def get_theoryOptions(self, offer):
        options = offer.theory_options.filter(is_active=True)
        return PublicCourseTheoryOptionSerializer(options, many=True).data

    def get_instructors(self, offer):
        # SchoolInstructor was retired (IDENT-04); the field stays for contract
        # stability and is always empty, as it was in practice before.
        return []

    def get_requirements(self, offer):
        return build_public_offer_requirements(self, offer)


__all__ = [
    "PublicCourseTheoryOptionSerializer",
    "PublicSchoolServiceSerializer",
    "PublicCourseOfferDetailSerializer",
]
