"""Polish wording for the DRF messages its own Polish catalogue leaves in English."""

from rest_framework import exceptions, fields, serializers, validators

_ENTRIES_AT_MOST = "Liczba pozycji: najwyżej {max_length}."
_ENTRIES_AT_LEAST = "Liczba pozycji: co najmniej {min_length}."

FIELD_MESSAGES = {
    fields.BigIntegerField: {"invalid": "Wymagana poprawna liczba całkowita."},
    fields.BooleanField: {"invalid": "Wybierz tak albo nie."},
    fields.CharField: {"invalid": "Podaj tekst."},
    fields.DateTimeField: {
        "make_aware": "Ta data z godziną nie istnieje w strefie czasowej {timezone}.",
        "overflow": "Data jest poza obsługiwanym zakresem.",
    },
    fields.DictField: {"empty": "To pole nie może być puste."},
    fields.FloatField: {"overflow": "Liczba jest za duża."},
    fields.ListField: {"min_length": _ENTRIES_AT_LEAST, "max_length": _ENTRIES_AT_MOST},
    fields.SlugField: {
        "invalid_unicode": "Podaj identyfikator z liter, cyfr, podkreśleń albo myślników."
    },
    fields.UUIDField: {"invalid": "Niepoprawny identyfikator."},
    serializers.ListSerializer: {"min_length": _ENTRIES_AT_LEAST, "max_length": _ENTRIES_AT_MOST},
}


def use_polish_messages():
    # A field collects these when it is built, and every serializer instance builds its own
    # fields, so setting them at startup reaches every request.
    for field, messages in FIELD_MESSAGES.items():
        field.default_error_messages = {**field.default_error_messages, **messages}
    validators.ProhibitSurrogateCharactersValidator.message = "Tekst zawiera niedozwolony znak."
    exceptions.Throttled.extra_detail_singular = "Spróbuj ponownie za {wait} s."
    exceptions.Throttled.extra_detail_plural = "Spróbuj ponownie za {wait} s."
    exceptions.ValidationError.default_detail = "Niepoprawne dane."
