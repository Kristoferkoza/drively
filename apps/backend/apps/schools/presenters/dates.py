"""Formatting helpers for school API payloads."""

MONTH_LABELS = (
    ("Sty", "Styczeń"),
    ("Lut", "Luty"),
    ("Mar", "Marzec"),
    ("Kwi", "Kwiecień"),
    ("Maj", "Maj"),
    ("Cze", "Czerwiec"),
    ("Lip", "Lipiec"),
    ("Sie", "Sierpień"),
    ("Wrz", "Wrzesień"),
    ("Paź", "Październik"),
    ("Lis", "Listopad"),
    ("Gru", "Grudzień"),
)


def format_availability_time(value):
    return value.strftime("%H:%M")
