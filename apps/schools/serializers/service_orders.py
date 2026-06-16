from ..services.lessons import get_bookable_driving_hour_units
from .common import DrivingHourBalance, serializers


class DrivingHourBalanceSerializer(serializers.ModelSerializer):
    schoolUuid = serializers.UUIDField(source="school.uuid")
    schoolName = serializers.CharField(source="school.name")
    serviceUuid = serializers.UUIDField(source="service.uuid")
    serviceName = serializers.CharField(source="service.name")
    serviceOrderUuid = serializers.UUIDField(source="service_order.uuid")
    category = serializers.SerializerMethodField()
    status = serializers.SerializerMethodField()
    purchasedUnits = serializers.IntegerField(source="purchased_units")
    usedUnits = serializers.IntegerField(source="used_units")
    scheduledUnits = serializers.SerializerMethodField()
    availableUnits = serializers.SerializerMethodField()
    unitLabel = serializers.CharField(source="unit_label")
    expiresAt = serializers.DateTimeField(source="expires_at", allow_null=True)
    createdAt = serializers.DateTimeField(source="created_at")

    class Meta:
        model = DrivingHourBalance
        fields = (
            "uuid",
            "schoolUuid",
            "schoolName",
            "serviceUuid",
            "serviceName",
            "serviceOrderUuid",
            "category",
            "status",
            "purchasedUnits",
            "usedUnits",
            "scheduledUnits",
            "availableUnits",
            "unitLabel",
            "expiresAt",
            "createdAt",
        )

    def get_category(self, balance):
        if balance.category_id:
            return balance.category.code
        codes = list(
            balance.service.categories.order_by("display_order", "code").values_list(
                "code",
                flat=True,
            )
        )
        return codes[0] if len(codes) == 1 else None

    def get_status(self, balance):
        return balance.status.lower()

    def get_scheduledUnits(self, balance):
        return balance.available_units - get_bookable_driving_hour_units(balance)

    def get_availableUnits(self, balance):
        return get_bookable_driving_hour_units(balance)
