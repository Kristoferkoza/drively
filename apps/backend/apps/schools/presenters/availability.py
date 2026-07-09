"""Availability payload builders shared outside the serializer layer."""

from ..models import AvailabilityWeekday
from .dates import format_availability_time

WEEKDAY_KEYS = (
    "MONDAY",
    "TUESDAY",
    "WEDNESDAY",
    "THURSDAY",
    "FRIDAY",
    "SATURDAY",
    "SUNDAY",
)
WEEKDAY_KEY_TO_VALUE = {
    "MONDAY": AvailabilityWeekday.MONDAY,
    "TUESDAY": AvailabilityWeekday.TUESDAY,
    "WEDNESDAY": AvailabilityWeekday.WEDNESDAY,
    "THURSDAY": AvailabilityWeekday.THURSDAY,
    "FRIDAY": AvailabilityWeekday.FRIDAY,
    "SATURDAY": AvailabilityWeekday.SATURDAY,
    "SUNDAY": AvailabilityWeekday.SUNDAY,
}
WEEKDAY_VALUE_TO_KEY = {value: key for key, value in WEEKDAY_KEY_TO_VALUE.items()}


def empty_weekly_availability():
    return {day: {"enabled": False, "ranges": []} for day in WEEKDAY_KEYS}


def build_weekly_availability(slots):
    availability = empty_weekly_availability()
    for slot in slots:
        if slot.weekday is None or not slot.is_available:
            continue

        day_key = WEEKDAY_VALUE_TO_KEY.get(slot.weekday)
        if day_key is None:
            continue

        availability[day_key]["enabled"] = True
        availability[day_key]["ranges"].append(
            {
                "from": format_availability_time(slot.starts_at),
                "to": format_availability_time(slot.ends_at),
            }
        )

    for day in availability.values():
        day["ranges"].sort(key=lambda item: item["from"])
    return availability


def build_date_exceptions(slots):
    return [
        {
            "uuid": str(slot.uuid),
            "date": slot.date.isoformat(),
            "from": format_availability_time(slot.starts_at),
            "to": format_availability_time(slot.ends_at),
            "isAvailable": slot.is_available,
            "note": slot.note,
        }
        for slot in slots
        if slot.date is not None
    ]
