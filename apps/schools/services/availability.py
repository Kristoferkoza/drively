from django.utils import timezone

from ..models import InstructorAvailabilitySlot


def normalize_local_time(value):
    return timezone.localtime(value).time().replace(second=0, microsecond=0)


def is_lesson_within_availability(school, instructor, starts_at, ends_at):
    local_start = timezone.localtime(starts_at)
    local_end = timezone.localtime(ends_at)
    if local_start.date() != local_end.date():
        return False

    start_time = normalize_local_time(starts_at)
    end_time = normalize_local_time(ends_at)
    slots = InstructorAvailabilitySlot.objects.filter(
        school=school,
        instructor=instructor,
    )

    if slots.filter(
        date=local_start.date(),
        is_available=False,
        starts_at__lt=end_time,
        ends_at__gt=start_time,
    ).exists():
        return False

    if slots.filter(
        date=local_start.date(),
        is_available=True,
        starts_at__lte=start_time,
        ends_at__gte=end_time,
    ).exists():
        return True

    return slots.filter(
        weekday=local_start.weekday(),
        date__isnull=True,
        is_available=True,
        starts_at__lte=start_time,
        ends_at__gte=end_time,
    ).exists()


def replace_availability_slots(school, instructor, validated_data):
    base_queryset = InstructorAvailabilitySlot.objects.filter(
        school=school,
        instructor=instructor,
    )

    if "weeklyAvailability" in validated_data:
        base_queryset.filter(date__isnull=True).delete()
        weekly_slots = []
        for day_key, day_value in validated_data["weeklyAvailability"].items():
            if not day_value["enabled"]:
                continue
            weekday = (
                "MONDAY",
                "TUESDAY",
                "WEDNESDAY",
                "THURSDAY",
                "FRIDAY",
                "SATURDAY",
                "SUNDAY",
            ).index(day_key)
            for availability_range in day_value["ranges"]:
                weekly_slots.append(
                    InstructorAvailabilitySlot(
                        school=school,
                        instructor=instructor,
                        weekday=weekday,
                        starts_at=availability_range["from"],
                        ends_at=availability_range["to"],
                        is_available=True,
                    )
                )
        InstructorAvailabilitySlot.objects.bulk_create(weekly_slots)

    if "dateExceptions" in validated_data:
        base_queryset.filter(date__isnull=False).delete()
        exception_slots = [
            InstructorAvailabilitySlot(
                school=school,
                instructor=instructor,
                date=item["date"],
                starts_at=item["starts_at"],
                ends_at=item["ends_at"],
                is_available=item["is_available"],
                note=item["note"],
            )
            for item in validated_data["dateExceptions"]
        ]
        InstructorAvailabilitySlot.objects.bulk_create(exception_slots)
