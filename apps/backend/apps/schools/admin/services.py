from django.contrib import admin

from apps.payments.admin.read_only import OperatorApiOnlyAdmin

from ..models import DrivingHourBalance, SchoolService, SchoolServiceOrder


@admin.register(SchoolService)
class SchoolServiceAdmin(admin.ModelAdmin):
    list_display = (
        "school",
        "name",
        "service_type",
        "fulfillment_type",
        "available_as_course_addon",
        "available_standalone",
        "course_addon_price",
        "standalone_price",
        "is_active",
    )
    search_fields = ("school__name", "name", "description")
    list_filter = (
        "service_type",
        "fulfillment_type",
        "available_as_course_addon",
        "available_standalone",
        "is_active",
    )
    readonly_fields = ("uuid", "created_at", "updated_at")
    autocomplete_fields = ("school", "categories")
    filter_horizontal = ("categories",)


@admin.register(SchoolServiceOrder)
class SchoolServiceOrderAdmin(OperatorApiOnlyAdmin):
    list_display = (
        "school",
        "service",
        "user",
        "status",
        "fulfillment_type",
        "quantity",
        "total_amount",
        "paid_at",
    )
    search_fields = (
        "school__name",
        "service__name",
        "user__email",
        "checkout_session__provider_reference",
    )
    list_filter = ("status", "service_type", "fulfillment_type", "school")
    readonly_fields = ("uuid", "created_at", "updated_at")
    autocomplete_fields = ("school", "service", "user", "checkout_session")


@admin.register(DrivingHourBalance)
class DrivingHourBalanceAdmin(OperatorApiOnlyAdmin):
    list_display = (
        "school",
        "service",
        "user",
        "category",
        "status",
        "purchased_units",
        "used_units",
        "unit_label",
    )
    search_fields = ("school__name", "service__name", "user__email")
    list_filter = ("status", "school", "category")
    readonly_fields = ("uuid", "created_at", "updated_at")
    autocomplete_fields = ("school", "service", "service_order", "user", "category")
