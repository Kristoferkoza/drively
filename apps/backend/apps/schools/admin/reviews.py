from django.contrib import admin

from ..models import SchoolReview


@admin.register(SchoolReview)
class SchoolReviewAdmin(admin.ModelAdmin):
    list_display = ("author_name", "school", "category", "rating", "date", "status")
    search_fields = ("author_name", "school__name", "comment")
    list_filter = ("status", "rating", "category")
    readonly_fields = ("uuid", "status")
    autocomplete_fields = ("school", "category", "author", "enrollment")
