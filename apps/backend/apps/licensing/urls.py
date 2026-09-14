from django.urls import path

from .api.categories import LicenseCategoryEligibilityView, LicenseCategoryListView

urlpatterns = [
    path("categories/", LicenseCategoryListView.as_view(), name="license-category-list"),
    path(
        "categories/<str:code>/eligibility/",
        LicenseCategoryEligibilityView.as_view(),
        name="license-category-eligibility",
    ),
]
