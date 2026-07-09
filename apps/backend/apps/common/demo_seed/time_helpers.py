from datetime import datetime, time, timedelta

from django.utils import timezone


def demo_datetime_on_date(date_value, *, hour: int, minute: int = 0):
    return timezone.make_aware(
        datetime.combine(
            date_value,
            time(hour=hour, minute=minute),
        )
    )


def demo_datetime_at(now, *, days_offset: int, hour: int, minute: int = 0):
    return demo_datetime_on_date(
        timezone.localdate(now) + timedelta(days=days_offset),
        hour=hour,
        minute=minute,
    )
