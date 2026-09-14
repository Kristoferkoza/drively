from datetime import time, timedelta

from django.utils import timezone
from rest_framework import serializers

from ..presenters.availability import WEEKDAY_KEYS


class AvailabilityWriteSerializer(serializers.Serializer):
    weeklyAvailability = serializers.DictField(required=False)
    dateExceptions = serializers.ListField(
        child=serializers.DictField(),
        required=False,
    )

    default_error_messages = {
        "invalid_weekday": "Nieprawidłowy dzień tygodnia.",
        "invalid_time": "Godzina musi mieć format HH:mm.",
        "invalid_range": "Godzina zakończenia musi być późniejsza niż rozpoczęcia.",
        "missing_range": "Włączony dzień musi mieć co najmniej jeden zakres godzin.",
        "overlap": "Zakresy dostępności nie mogą na siebie nachodzić.",
    }

    def _parse_time(self, value):
        if not isinstance(value, str):
            raise serializers.ValidationError(
                self.error_messages["invalid_time"], code="invalid_time"
            )
        try:
            parsed = time.fromisoformat(value.strip())
        except ValueError as exc:
            raise serializers.ValidationError(
                self.error_messages["invalid_time"], code="invalid_time"
            ) from exc
        return parsed.replace(second=0, microsecond=0)

    def _validate_ranges(self, ranges):
        if not isinstance(ranges, list):
            raise serializers.ValidationError(
                self.error_messages["missing_range"], code="missing_range"
            )

        normalized_ranges = []
        for availability_range in ranges:
            if not isinstance(availability_range, dict):
                raise serializers.ValidationError(
                    self.error_messages["invalid_range"], code="invalid_range"
                )
            starts_at = self._parse_time(availability_range.get("from"))
            ends_at = self._parse_time(availability_range.get("to"))
            if ends_at <= starts_at:
                raise serializers.ValidationError(
                    self.error_messages["invalid_range"], code="invalid_range"
                )
            normalized_ranges.append({"from": starts_at, "to": ends_at})

        normalized_ranges.sort(key=lambda item: item["from"])
        previous_end = None
        for availability_range in normalized_ranges:
            if previous_end is not None and availability_range["from"] < previous_end:
                raise serializers.ValidationError(
                    self.error_messages["overlap"], code="availability_overlap"
                )
            previous_end = availability_range["to"]
        return normalized_ranges

    def _validate_weekly_availability(self, value):
        if not isinstance(value, dict):
            raise serializers.ValidationError(
                "Nieprawidłowa struktura dostępności.", code="invalid_availability"
            )

        normalized = {}
        for day_key in WEEKDAY_KEYS:
            day_value = value.get(day_key, {})
            if not isinstance(day_value, dict):
                raise serializers.ValidationError(
                    {day_key: self.error_messages["invalid_weekday"]}, code="invalid_weekday"
                )

            enabled = bool(day_value.get("enabled", False))
            ranges = self._validate_ranges(day_value.get("ranges", [])) if enabled else []
            if enabled and not ranges:
                raise serializers.ValidationError(
                    {day_key: self.error_messages["missing_range"]}, code="missing_range"
                )
            normalized[day_key] = {"enabled": enabled, "ranges": ranges}

        return normalized

    def _validate_date_exceptions(self, value):
        if not isinstance(value, list):
            raise serializers.ValidationError(
                "Nieprawidłowa struktura wyjątków.", code="invalid_exceptions"
            )

        normalized = []
        for item in value:
            if not isinstance(item, dict):
                raise serializers.ValidationError(
                    "Nieprawidłowy wyjątek dostępności.", code="invalid_exception"
                )
            date_value = serializers.DateField().to_internal_value(item.get("date"))
            starts_at = self._parse_time(item.get("from"))
            ends_at = self._parse_time(item.get("to"))
            if ends_at <= starts_at:
                raise serializers.ValidationError(
                    self.error_messages["invalid_range"], code="invalid_range"
                )
            normalized.append(
                {
                    "date": date_value,
                    "starts_at": starts_at,
                    "ends_at": ends_at,
                    "is_available": bool(item.get("isAvailable", False)),
                    "note": str(item.get("note", ""))[:255],
                }
            )

        normalized.sort(key=lambda item: (item["date"], item["starts_at"]))
        previous_by_date = {}
        for item in normalized:
            previous_end = previous_by_date.get(item["date"])
            if previous_end is not None and item["starts_at"] < previous_end:
                raise serializers.ValidationError(
                    {"dateExceptions": self.error_messages["overlap"]}, code="availability_overlap"
                )
            previous_by_date[item["date"]] = item["ends_at"]
        return normalized

    def validate(self, attrs):
        if "weeklyAvailability" in attrs:
            attrs["weeklyAvailability"] = self._validate_weekly_availability(
                attrs["weeklyAvailability"]
            )
        if "dateExceptions" in attrs:
            attrs["dateExceptions"] = self._validate_date_exceptions(attrs["dateExceptions"])
        return attrs


class InstructorAvailabilityProfileSerializer(serializers.Serializer):
    uuid = serializers.UUIDField()
    name = serializers.CharField()
    email = serializers.EmailField()
    categories = serializers.ListField(child=serializers.CharField())
    weeklyAvailability = serializers.DictField()
    dateExceptions = serializers.ListField(child=serializers.DictField())


class SchoolAvailabilitySerializer(serializers.Serializer):
    schoolAvailability = serializers.DictField()
    schoolDateExceptions = serializers.ListField(child=serializers.DictField())
    instructors = InstructorAvailabilityProfileSerializer(many=True)


class MyInstructorAvailabilitySerializer(serializers.Serializer):
    uuid = serializers.UUIDField()
    name = serializers.CharField()
    email = serializers.EmailField()
    categories = serializers.ListField(child=serializers.CharField())
    weeklyAvailability = serializers.DictField()
    dateExceptions = serializers.ListField(child=serializers.DictField())


class InstructorLessonSlotQuerySerializer(serializers.Serializer):
    instructorUuid = serializers.UUIDField()
    vehicleUuid = serializers.UUIDField(required=False, allow_null=True)
    enrollmentUuid = serializers.UUIDField(required=False, allow_null=True)
    drivingHourBalanceUuid = serializers.UUIDField(required=False, allow_null=True)
    dateFrom = serializers.DateField(required=False)
    dateTo = serializers.DateField(required=False)
    durationMinutes = serializers.IntegerField(
        min_value=30,
        max_value=240,
        required=False,
        default=90,
    )
    stepMinutes = serializers.IntegerField(
        min_value=15,
        max_value=120,
        required=False,
        default=30,
    )

    def validate(self, attrs):
        if attrs.get("enrollmentUuid") and attrs.get("drivingHourBalanceUuid"):
            raise serializers.ValidationError(
                {"fields": "Wybierz kurs albo saldo godzin, nie oba źródła jednocześnie."},
                code="lesson_source_ambiguous",
            )

        date_from = attrs.get("dateFrom") or timezone.localdate()
        date_to = attrs.get("dateTo") or date_from + timedelta(days=13)
        if date_to < date_from:
            raise serializers.ValidationError(
                {"dateTo": "Data końcowa nie może być wcześniejsza niż data początkowa."},
                code="date_to_before_date_from",
            )
        if (date_to - date_from).days > 30:
            raise serializers.ValidationError(
                {"dateTo": "Zakres wyszukiwania może obejmować maksymalnie 31 dni."},
                code="date_range_too_long",
            )
        attrs["dateFrom"] = date_from
        attrs["dateTo"] = date_to
        return attrs


class InstructorLessonSlotSerializer(serializers.Serializer):
    startsAt = serializers.DateTimeField()
    endsAt = serializers.DateTimeField()
    startTime = serializers.CharField()
    endTime = serializers.CharField()


class InstructorLessonSlotDaySerializer(serializers.Serializer):
    date = serializers.DateField()
    weekday = serializers.IntegerField(min_value=0, max_value=6)
    slots = InstructorLessonSlotSerializer(many=True)


class InstructorLessonSlotResponseSerializer(serializers.Serializer):
    instructorUuid = serializers.UUIDField()
    vehicleUuid = serializers.UUIDField(required=False, allow_null=True)
    enrollmentUuid = serializers.UUIDField(required=False, allow_null=True)
    drivingHourBalanceUuid = serializers.UUIDField(required=False, allow_null=True)
    dateFrom = serializers.DateField()
    dateTo = serializers.DateField()
    durationMinutes = serializers.IntegerField()
    stepMinutes = serializers.IntegerField()
    days = InstructorLessonSlotDaySerializer(many=True)
