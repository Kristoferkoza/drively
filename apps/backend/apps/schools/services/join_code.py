"""The school join code is a shared secret, so it has to be revocable.

Rotation invalidates the old code as it is written, and the enabled flag closes the door without changing what is printed on it.
"""

from django.db import IntegrityError, transaction

from ..models import DrivingSchool
from ..models.utils import generate_school_join_code

# The code is 40 bits of hex, so a collision is a lottery win rather than a
# risk, but the column is unique, and a lost lottery must not be a 500.
_ROTATION_ATTEMPTS = 5


def rotate_school_join_code(school: DrivingSchool) -> str:
    """Replace the school's join code and return the new one.

    Joining looks the code up on the school row, so both are never valid at once.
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
