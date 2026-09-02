from django.conf import settings
from django.conf.urls.static import static
from django.contrib import admin
from django.urls import include, path
from drf_spectacular.views import SpectacularAPIView, SpectacularSwaggerView

from apps.common.health import healthz

urlpatterns = [
    # Outside /api/ on purpose: RowLevelSecurityMiddleware enters the restricted
    # tenant role only for that prefix, and a health check must not.
    path("healthz", healthz, name="healthz"),
    path("admin/", admin.site.urls),
    path("api/schema/", SpectacularAPIView.as_view(), name="schema"),
    path("api/docs/", SpectacularSwaggerView.as_view(url_name="schema"), name="swagger-ui"),
    path("api/v1/auth/", include("apps.users.urls")),
    path("api/v1/support/", include("apps.common.support_urls")),
    path("api/v1/theory/", include("apps.theory.urls")),
    path("api/v1/licensing/", include("apps.licensing.urls")),
    path("api/v1/payments/", include("apps.payments.urls")),
    path("api/v1/schools/", include("apps.schools.urls")),
    path("api/v1/dashboard/", include("apps.schools.dashboard_urls")),
    path("api/v1/driver-zone/", include("apps.driver_zone.urls")),
]

if settings.DEBUG:
    urlpatterns += static(settings.MEDIA_URL, document_root=settings.MEDIA_ROOT)
