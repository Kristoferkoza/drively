from .real_torun import REAL_TORUN_SCHOOLS
from .real_warsaw import REAL_WARSAW_SCHOOLS

SCHOOLS = [
    *REAL_WARSAW_SCHOOLS,
    *REAL_TORUN_SCHOOLS,
]

__all__ = [
    "SCHOOLS",
    "REAL_WARSAW_SCHOOLS",
    "REAL_TORUN_SCHOOLS",
]
