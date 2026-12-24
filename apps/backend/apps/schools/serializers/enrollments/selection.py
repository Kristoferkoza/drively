from collections.abc import Mapping
from typing import TYPE_CHECKING

from rest_framework import serializers

from ...models import (
    CourseTheoryMode,
    SchoolCourseTheoryOption,
    SchoolService,
    SchoolServicePurchaseContext,
)

if TYPE_CHECKING:
    from django_stubs_ext import StrOrPromise


class CourseEnrollmentSelectionMixin:
    error_messages: "Mapping[str, StrOrPromise]"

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
                    {"selectedTheoryMode": self.error_messages["invalid_theory_mode"]},
                    code="invalid_theory_mode",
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
                {"selectedTheoryMode": self.error_messages["invalid_theory_mode"]},
                code="invalid_theory_mode",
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
                    {"selectedTheoryMode": self.error_messages["invalid_theory_mode"]},
                    code="invalid_theory_mode",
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
                {"selectedServiceAddons": self.error_messages["invalid_service_addons"]},
                code="invalid_service_addons",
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
                {"selectedServiceAddons": self.error_messages["invalid_service_addons"]},
                code="invalid_service_addons",
            )

        selected_addons = []
        for item in selected_addons_data:
            uuid_text = str(item["uuid"])
            quantity = item["quantity"]
            service = services_by_uuid[uuid_text]
            if not self._service_matches_offer_category(service, offer):
                raise serializers.ValidationError(
                    {"selectedServiceAddons": self.error_messages["invalid_service_addons"]},
                    code="invalid_service_addons",
                )
            if not self._is_valid_quantity(service, quantity):
                raise serializers.ValidationError(
                    {
                        "selectedServiceAddons": self.error_messages[
                            "invalid_service_addon_quantity"
                        ]
                    },
                    code="invalid_service_addon_quantity",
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
