"""Public serializer exports for the schools app.

This package keeps the historical ``apps.schools.serializers`` import path while
splitting serializers into domain-specific modules.
"""

from .common import *  # noqa: F401,F403
from .lessons import *  # noqa: F401,F403
from .availability import *  # noqa: F401,F403
from .membership import *  # noqa: F401,F403
from .announcements import *  # noqa: F401,F403
from .vehicles import *  # noqa: F401,F403
from .dashboard import *  # noqa: F401,F403
from .finances import *  # noqa: F401,F403
from .documents import *  # noqa: F401,F403
from .exams import *  # noqa: F401,F403
from .readiness import *  # noqa: F401,F403
from .enrollments import *  # noqa: F401,F403
from .pricing import *  # noqa: F401,F403
from .public_search import *  # noqa: F401,F403
from .staff import *  # noqa: F401,F403
from .students import *  # noqa: F401,F403
from .settings import *  # noqa: F401,F403
from .reviews import *  # noqa: F401,F403
