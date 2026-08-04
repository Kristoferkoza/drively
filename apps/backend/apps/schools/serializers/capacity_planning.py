"""Will the school get through its contracted hours (L26-AN-10 slice 5/8, AN-009)."""

from rest_framework import serializers


class CapacityWeekSerializer(serializers.Serializer):
    weekStart = serializers.DateField()
    availableHours = serializers.FloatField()
    scheduledHours = serializers.FloatField()
    freeHours = serializers.FloatField()
    # Free hours minus the share history says will be cancelled or missed. Sent
    # already multiplied, because a reader handed a raw figure and a rate next
    # to each other will mostly not do the multiplication.
    effectiveFreeHours = serializers.FloatField()
    instructorCount = serializers.IntegerField()


class CapacityCategoryQueueSerializer(serializers.Serializer):
    category = serializers.CharField()
    studentCount = serializers.IntegerField()
    outstandingHours = serializers.FloatField()


class CapacityReliefSerializer(serializers.Serializer):
    membershipUuid = serializers.CharField()
    name = serializers.CharField()
    queueCount = serializers.IntegerField()
    freeHours = serializers.FloatField()


class CapacityPlanSerializer(serializers.Serializer):
    horizonWeeks = serializers.IntegerField()
    windowFrom = serializers.DateField()
    windowTo = serializers.DateField()
    # Percent, over the last 90 days.
    cancellationRate = serializers.FloatField()
    weeks = CapacityWeekSerializer(many=True)
    outstandingHours = serializers.FloatField()
    effectiveSupplyHours = serializers.FloatField()
    # Positive is a surplus, negative a shortfall. It is exactly the two fields
    # above it subtracted, so the reader can check the forecast by hand.
    balanceHours = serializers.FloatField()
    weeksToClearBacklog = serializers.FloatField(allow_null=True)
    categoryQueues = CapacityCategoryQueueSerializer(many=True)
    # Categories with hours owed and no working car. Their availability is real
    # and their capacity is zero, which no amount of scheduling fixes.
    categoriesWithoutVehicle = serializers.ListField(child=serializers.CharField())
    instructorsNeedingRelief = CapacityReliefSerializer(many=True)
    estimatedDaysToFirstLesson = serializers.IntegerField(allow_null=True)
