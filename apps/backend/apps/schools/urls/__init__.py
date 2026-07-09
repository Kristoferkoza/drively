"""Grouped URL patterns for the schools domain."""

from .panel import urlpatterns as panel_urlpatterns
from .public import urlpatterns as public_urlpatterns
from .student import urlpatterns as student_urlpatterns
from .work import urlpatterns as work_urlpatterns

urlpatterns = [
    *panel_urlpatterns,
    *student_urlpatterns,
    *work_urlpatterns,
    *public_urlpatterns,
]
