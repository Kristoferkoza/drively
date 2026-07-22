"""ONB-03: the school join code is a shared secret, so it has to be revocable.

The code was generated once at creation and never rotated, which meant a leak
was permanent — anyone holding it could keep knocking forever. Two controls
replace that: rotation invalidates the old code the moment it is written, and
the enabled flag closes the door without changing what is printed on it.
"""

from django.db import IntegrityError, transaction

from ..models import DrivingSchool
from ..models.utils import generate_school_join_code

# The code is 40 bits of hex, so a collision is a lottery win rather than a
# risk — but the column is unique, and a lost lottery must not be a 500.
_ROTATION_ATTEMPTS = 5


def rotate_school_join_code(school: DrivingSchool) -> str:
    """Replace the school's join code and return the new one.

    The previous code stops working as soon as this returns: joining looks the
    code up on the school row, so there is no window in which both are valid.
    """
    for _ in range(_ROTATION_ATTEMPTS):
        candidate = generate_school_join_code()
        try:
            with transaction.atomic():
                school.join_code = candidate
                school.save(update_fields=["join_code", "updated_at"])
        except IntegrityError:
            continue
        return candidate

    raise IntegrityError("Nie udało się wygenerować unikalnego kodu szkoły.")
