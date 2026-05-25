"""Compatibility exports for school API views.

The implementation lives in ``apps.schools.api`` domain modules. Existing URL
imports still use this module to keep the refactor behavior-preserving.
"""

from .api import *  # noqa: F401,F403
