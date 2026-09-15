"""One account per address, whatever the letter case.

Every sign-in path looks accounts up with `email__iexact`, so two rows that differ only in case would make the lookup ambiguous; the database refuses the second one even when two requests race past the check in code.
"""

import pytest
from django.db import IntegrityError, transaction

from tests.helpers.users import create_user

pytestmark = pytest.mark.django_db


def test_a_second_account_differing_only_in_letter_case_is_refused():
    create_user("Kursantka.Ala@example.com")

    with pytest.raises(IntegrityError), transaction.atomic():
        create_user("kursantka.ala@example.com")
