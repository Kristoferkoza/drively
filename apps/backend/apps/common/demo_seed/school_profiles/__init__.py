from .torun import TORUN_SCHOOLS
from .warsaw import WARSAW_SCHOOLS

SCHOOLS = [
    *WARSAW_SCHOOLS,
    *TORUN_SCHOOLS,
]

__all__ = [
    "SCHOOLS",
    "TORUN_SCHOOLS",
    "WARSAW_SCHOOLS",
]
