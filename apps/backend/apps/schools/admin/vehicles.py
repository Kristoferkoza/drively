from django.contrib import admin

from ..models import SchoolVehicle


@admin.register(SchoolVehicle)
class SchoolVehicleAdmin(admin.ModelAdmin):
    list_display = (
        "brand",
        "model",
        "year",
        "registration_number",
        "license_category",
        "transmission",
        "status",
        "school",
    )
    search_fields = ("brand", "model", "registration_number", "school__name")
    list_filter = ("status", "transmission", "license_category", "school__city")
    readonly_fields = ("uuid", "status")
    autocomplete_fields = ("school", "license_category")
