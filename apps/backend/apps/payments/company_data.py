"""The company data a school gives before it is allowed to sell (L26-PAY-02).

Three numbers, each with a checksum built into it, and checking those checksums
is the whole reason this module exists. A typed NIP that is one digit off looks
exactly like a real one, and the place that would find out is the transfer that
does not arrive, weeks later, with money already taken from a learner.

The owner's decision of 2026-08-11 is deliberately not an external KYC
integration: the school types its numbers in the panel and a human approves the
account before the first sale. For a pilot with a handful of schools that is
enough, and the checksums do the work an integration would otherwise be asked
for at ten times the cost.
"""

from django.core.exceptions import ValidationError

TAX_ID_WEIGHTS = (6, 5, 7, 2, 3, 4, 5, 6, 7)
REGON_9_WEIGHTS = (8, 9, 2, 3, 4, 5, 6, 7)
REGON_14_WEIGHTS = (2, 4, 8, 5, 0, 9, 7, 3, 6, 1, 2, 4, 8)

# Polish IBAN: PL plus 26 digits. The country is fixed on purpose, because a
# payout account outside the country is a decision about settlement, not a field
# somebody fills in silently.
BANK_ACCOUNT_LENGTH = 26
IBAN_COUNTRY = "PL"
# P and L as their ISO 13616 numbers (A is 10), used when the country code moves
# to the back of the number for the mod 97 check.
IBAN_COUNTRY_DIGITS = "2521"


def _digits(value: str) -> str:
    return "".join(character for character in value if character.isdigit())


def normalize_tax_id(value: str) -> str:
    """NIP without the dashes and spaces people type it with."""
    return _digits(value)


def normalize_registry_id(value: str) -> str:
    return _digits(value)


def normalize_bank_account(value: str) -> str:
    """The account number as a bare IBAN, whatever grouping was typed."""
    stripped = "".join(value.split()).upper()
    if stripped.startswith(IBAN_COUNTRY):
        return stripped
    return f"{IBAN_COUNTRY}{_digits(stripped)}"


def validate_tax_id(value: str) -> str:
    number = normalize_tax_id(value)
    if len(number) != 10:
        raise ValidationError("NIP ma dziesięć cyfr.")

    checksum = sum(
        weight * int(digit) for weight, digit in zip(TAX_ID_WEIGHTS, number, strict=False)
    )
    if checksum % 11 != int(number[9]):
        raise ValidationError("Ten NIP nie istnieje. Sprawdź, czy nie ma w nim literówki.")
    return number


def validate_registry_id(value: str) -> str:
    number = normalize_registry_id(value)
    if len(number) not in (9, 14):
        raise ValidationError("REGON ma dziewięć albo czternaście cyfr.")

    weights = REGON_9_WEIGHTS if len(number) == 9 else REGON_14_WEIGHTS
    checksum = sum(weight * int(digit) for weight, digit in zip(weights, number, strict=False))
    if checksum % 11 % 10 != int(number[-1]):
        raise ValidationError("Ten REGON nie istnieje. Sprawdź, czy nie ma w nim literówki.")
    return number


def validate_bank_account(value: str) -> str:
    account = normalize_bank_account(value)
    number = account[len(IBAN_COUNTRY) :]

    if not number.isdigit() or len(number) != BANK_ACCOUNT_LENGTH:
        raise ValidationError("Numer rachunku ma 26 cyfr.")

    # The first two digits are the IBAN check digits. ISO 13616 moves the four
    # leading characters (PL and those two) to the back before the modulo.
    rearranged = f"{number[2:]}{IBAN_COUNTRY_DIGITS}{number[:2]}"
    if int(rearranged) % 97 != 1:
        raise ValidationError(
            "Ten numer rachunku jest niepoprawny. Sprawdź, czy nie ma w nim literówki."
        )
    return account
