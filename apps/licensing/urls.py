from django.urls import path

from .views import LicenseCategoryEligibilityView, LicenseCategoryListView

urlpatterns = [
    path("categories/", LicenseCategoryListView.as_view(), name="license-category-list"),
    path(
        "categories/<str:code>/eligibility/",
        LicenseCategoryEligibilityView.as_view(),
        name="license-category-eligibility",
    ),
]
