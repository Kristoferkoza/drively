from decimal import Decimal

from django.db.models import Sum
from rest_framework import serializers

from ..models import DrivingHourBalance, DrivingHourBalanceStatus, DrivingLessonStatus
from ..selectors.lessons import lesson_status_q


class SchoolStudentAdditionalHourBalanceSerializer(serializers.Serializer):
    uuid = serializers.UUIDField()
    serviceName = serializers.CharField()
    status = serializers.CharField()
    purchasedUnits = serializers.FloatField(min_value=0)
    usedUnits = serializers.FloatField(min_value=0)
    scheduledUnits = serializers.FloatField(min_value=0)
    availableUnits = serializers.FloatField(min_value=0)
    unitLabel = serializers.CharField()


class SchoolStudentPracticeBalanceSerializer(serializers.Serializer):
    requiredUnits = serializers.FloatField(min_value=0)
    completedUnits = serializers.FloatField(min_value=0)
    scheduledUnits = serializers.FloatField(min_value=0)
    cancelledUnits = serializers.FloatField(min_value=0)
    noShowUnits = serializers.FloatField(min_value=0)
    remainingUnits = serializers.FloatField(min_value=0)
    remainingAfterScheduledUnits = serializers.FloatField(min_value=0)
    lateCancellationLostUnits = serializers.FloatField(min_value=0)
    completionPercent = serializers.IntegerField(min_value=0, max_value=100)
    additionalPurchasedUnits = serializers.FloatField(min_value=0)
    additionalUsedUnits = serializers.FloatField(min_value=0)
    additionalScheduledUnits = serializers.FloatField(min_value=0)
    additionalAvailableUnits = serializers.FloatField(min_value=0)
    additionalBalances = SchoolStudentAdditionalHourBalanceSerializer(many=True)


def _sum_practice_units(queryset):
    return queryset.aggregate(total=Sum("practice_units"))["total"] or Decimal("0.00")


def _build_additional_balance_payload(balance) -> dict:
    scheduled_units = _sum_practice_units(
        balance.driving_lessons.filter(
            status__in=(
                DrivingLessonStatus.PROPOSED,
                DrivingLessonStatus.SCHEDULED,
            )
        )
    )
    available_units = max(balance.available_units - scheduled_units, Decimal("0.00"))
    return {
        "uuid": balance.uuid,
        "serviceName": balance.service.name,
        "status": balance.status,
        "purchasedUnits": balance.purchased_units,
        "usedUnits": balance.used_units,
        "scheduledUnits": scheduled_units,
        "availableUnits": available_units,
        "unitLabel": balance.unit_label,
    }


def build_school_student_practice_balance(enrollment) -> dict:
    lessons = enrollment.driving_lessons
    scheduled_units = _sum_practice_units(
        lessons.filter(
            status__in=(
                DrivingLessonStatus.PROPOSED,
                DrivingLessonStatus.SCHEDULED,
            )
        )
    )
    cancelled_units = _sum_practice_units(
        lessons.filter(lesson_status_q(DrivingLessonStatus.CANCELLED))
    )
    no_show_units = _sum_practice_units(lessons.filter(status=DrivingLessonStatus.NO_SHOW))
    late_cancellation_lost_units = _sum_practice_units(
        lessons.filter(status=DrivingLessonStatus.CANCELLED, hours_forfeited=True)
    )
    required_units = enrollment.practice_required
    completed_units = min(enrollment.practice_done, required_units)
    remaining_units = max(required_units - completed_units, Decimal("0.00"))
    remaining_after_scheduled_units = max(remaining_units - scheduled_units, Decimal("0.00"))
    completion_percent = (
        100
        if required_units == 0
        else round(min(completed_units, required_units) / required_units * 100)
    )
    balances = [
        _build_additional_balance_payload(balance)
        for balance in DrivingHourBalance.objects.filter(
            user=enrollment.user,
            school=enrollment.school,
            status=DrivingHourBalanceStatus.ACTIVE,
        )
        .filter(category__code=enrollment.category)
        .select_related("service")
        .order_by("service__name", "created_at", "id")
    ]

    return {
        "requiredUnits": required_units,
        "completedUnits": completed_units,
        "scheduledUnits": scheduled_units,
        "cancelledUnits": cancelled_units,
        "noShowUnits": no_show_units,
        "remainingUnits": remaining_units,
        "remainingAfterScheduledUnits": remaining_after_scheduled_units,
        "lateCancellationLostUnits": late_cancellation_lost_units,
        "completionPercent": completion_percent,
        "additionalPurchasedUnits": sum(balance["purchasedUnits"] for balance in balances),
        "additionalUsedUnits": sum(balance["usedUnits"] for balance in balances),
        "additionalScheduledUnits": sum(balance["scheduledUnits"] for balance in balances),
        "additionalAvailableUnits": sum(balance["availableUnits"] for balance in balances),
        "additionalBalances": balances,
    }
