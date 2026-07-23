"""Grouped URL patterns for the schools domain."""

from .admin import urlpatterns as admin_urlpatterns
from .panel import urlpatterns as panel_urlpatterns
from .public import urlpatterns as public_urlpatterns
from .student import urlpatterns as student_urlpatterns
from .work import urlpatterns as work_urlpatterns

urlpatterns = [
    *admin_urlpatterns,
    *panel_urlpatterns,
    *student_urlpatterns,
    *work_urlpatterns,
    *public_urlpatterns,
]
