from ..common import SchoolService, SchoolServicePurchaseContext, serializers


def public_service_matches_category(service, category_code: str) -> bool:
    category_codes = [category.code for category in service.categories.all()]
    return not category_codes or category_code in category_codes


class PublicSchoolServiceSerializer(serializers.ModelSerializer):
    serviceType = serializers.CharField(source="service_type")
    fulfillmentType = serializers.CharField(source="fulfillment_type")
    categories = serializers.SerializerMethodField()
    price = serializers.SerializerMethodField()
    unitLabel = serializers.CharField(source="unit_label")
    minQuantity = serializers.IntegerField(source="min_quantity")
    maxQuantity = serializers.IntegerField(source="max_quantity")
    discountRules = serializers.SerializerMethodField()
    availableAsCourseAddon = serializers.BooleanField(source="available_as_course_addon")
    availableStandalone = serializers.BooleanField(source="available_standalone")

    class Meta:
        model = SchoolService
        fields = (
            "uuid",
            "name",
            "description",
            "serviceType",
            "fulfillmentType",
            "categories",
            "price",
            "unitLabel",
            "minQuantity",
            "maxQuantity",
            "discountRules",
            "availableAsCourseAddon",
            "availableStandalone",
        )

    def get_categories(self, service):
        return [category.code for category in service.categories.all()]

    def get_price(self, service):
        return service.get_base_price_for_context(self._purchase_context())

    def get_discountRules(self, service):
        return service.get_discount_rules_for_context(self._purchase_context())

    def _purchase_context(self):
        return self.context.get(
            "purchase_context",
            SchoolServicePurchaseContext.STANDALONE,
        )


__all__ = ["PublicSchoolServiceSerializer", "public_service_matches_category"]
