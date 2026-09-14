from decimal import Decimal

from rest_framework import serializers

from ..models import (
    DrivingHourBalance,
    SchoolServiceOrder,
    SchoolServiceOrderFulfillmentStatus,
    SchoolServiceOrderStatus,
)
from ..services.lessons import get_bookable_driving_hour_units


class DrivingHourBalanceSerializer(serializers.ModelSerializer):
    schoolUuid = serializers.UUIDField(source="school.uuid")
    schoolName = serializers.CharField(source="school.name")
    serviceUuid = serializers.UUIDField(source="service.uuid")
    serviceName = serializers.CharField(source="service.name")
    serviceOrderUuid = serializers.UUIDField(source="service_order.uuid")
    category = serializers.SerializerMethodField()
    status = serializers.SerializerMethodField()
    purchasedUnits = serializers.FloatField(source="purchased_units")
    usedUnits = serializers.FloatField(source="used_units")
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

    def get_category(self, balance) -> str | None:
        if balance.category_id:
            return balance.category.code
        codes = list(
            balance.service.categories.order_by("display_order", "code").values_list(
                "code",
                flat=True,
            )
        )
        return codes[0] if len(codes) == 1 else None

    def get_status(self, balance) -> str:
        return balance.status.lower()

    def get_scheduledUnits(self, balance) -> Decimal:
        return balance.available_units - get_bookable_driving_hour_units(balance)

    def get_availableUnits(self, balance) -> Decimal:
        return get_bookable_driving_hour_units(balance)


class MySchoolServiceOrderSerializer(serializers.ModelSerializer):
    schoolUuid = serializers.UUIDField(source="school.uuid")
    schoolName = serializers.CharField(source="school.name")
    serviceUuid = serializers.UUIDField(source="service.uuid")
    serviceName = serializers.CharField(source="service.name")
    status = serializers.CharField()
    serviceType = serializers.CharField(source="service_type")
    fulfillmentType = serializers.CharField(source="fulfillment_type")
    fulfillmentStatus = serializers.CharField(source="fulfillment_status")
    quantity = serializers.IntegerField()
    unitLabel = serializers.CharField(source="unit_label")
    unitPrice = serializers.IntegerField(source="unit_price")
    totalAmount = serializers.IntegerField(source="total_amount")
    sourceLabel = serializers.CharField(source="source_label")
    paidAt = serializers.DateTimeField(source="paid_at", allow_null=True)
    fulfilledAt = serializers.DateTimeField(source="fulfilled_at", allow_null=True)
    fulfillmentNote = serializers.CharField(source="fulfillment_note")
    drivingHourBalanceUuid = serializers.SerializerMethodField()
    createdAt = serializers.DateTimeField(source="created_at")
    updatedAt = serializers.DateTimeField(source="updated_at")

    class Meta:
        model = SchoolServiceOrder
        fields = (
            "uuid",
            "schoolUuid",
            "schoolName",
            "serviceUuid",
            "serviceName",
            "status",
            "serviceType",
            "fulfillmentType",
            "fulfillmentStatus",
            "quantity",
            "unitLabel",
            "unitPrice",
            "totalAmount",
            "sourceLabel",
            "paidAt",
            "fulfilledAt",
            "fulfillmentNote",
            "drivingHourBalanceUuid",
            "metadata",
            "createdAt",
            "updatedAt",
        )

    def get_drivingHourBalanceUuid(self, order) -> str | None:
        try:
            return str(order.driving_hour_balance.uuid)
        except DrivingHourBalance.DoesNotExist:
            return None


class SchoolServiceOrderManagementSerializer(serializers.ModelSerializer):
    userUuid = serializers.UUIDField(source="user.uuid")
    customerName = serializers.SerializerMethodField()
    customerEmail = serializers.EmailField(source="user.email")
    schoolUuid = serializers.UUIDField(source="school.uuid")
    serviceUuid = serializers.UUIDField(source="service.uuid")
    serviceName = serializers.CharField(source="service.name")
    status = serializers.CharField()
    serviceType = serializers.CharField(source="service_type")
    fulfillmentType = serializers.CharField(source="fulfillment_type")
    fulfillmentStatus = serializers.CharField(source="fulfillment_status")
    quantity = serializers.IntegerField()
    unitLabel = serializers.CharField(source="unit_label")
    unitPrice = serializers.IntegerField(source="unit_price")
    totalAmount = serializers.IntegerField(source="total_amount")
    sourceLabel = serializers.CharField(source="source_label")
    paidAt = serializers.DateTimeField(source="paid_at", allow_null=True)
    fulfilledAt = serializers.DateTimeField(source="fulfilled_at", allow_null=True)
    fulfillmentNote = serializers.CharField(source="fulfillment_note")
    drivingHourBalanceUuid = serializers.SerializerMethodField()
    createdAt = serializers.DateTimeField(source="created_at")
    updatedAt = serializers.DateTimeField(source="updated_at")

    class Meta:
        model = SchoolServiceOrder
        fields = (
            "uuid",
            "userUuid",
            "customerName",
            "customerEmail",
            "schoolUuid",
            "serviceUuid",
            "serviceName",
            "status",
            "serviceType",
            "fulfillmentType",
            "fulfillmentStatus",
            "quantity",
            "unitLabel",
            "unitPrice",
            "totalAmount",
            "sourceLabel",
            "paidAt",
            "fulfilledAt",
            "fulfillmentNote",
            "drivingHourBalanceUuid",
            "metadata",
            "createdAt",
            "updatedAt",
        )

    def get_customerName(self, order) -> str:
        return order.user.get_full_name() or order.user.email

    def get_drivingHourBalanceUuid(self, order) -> str | None:
        try:
            return str(order.driving_hour_balance.uuid)
        except DrivingHourBalance.DoesNotExist:
            return None


class SchoolServiceOrderFulfillmentUpdateSerializer(serializers.Serializer):
    fulfillmentStatus = serializers.ChoiceField(
        choices=SchoolServiceOrderFulfillmentStatus.choices,
    )
    fulfillmentNote = serializers.CharField(
        required=False,
        allow_blank=True,
        max_length=1000,
    )

    def validate(self, attrs):
        if self.instance.status != SchoolServiceOrderStatus.PAID:
            raise serializers.ValidationError(
                "Można aktualizować wyłącznie realizację opłaconego zamówienia.",
                code="order_not_paid",
            )
        return attrs

    def update(self, instance, validated_data):
        instance.mark_fulfillment_status(
            validated_data["fulfillmentStatus"],
            note=validated_data.get("fulfillmentNote"),
        )
        return instance

    def create(self, validated_data):
        raise NotImplementedError


class MySchoolServiceOrderListResponseSerializer(serializers.Serializer):
    """The envelope this list actually answers with.

    The view paginates and the schema said "a bare array", so the mobile client silently rendered nothing.
    """

    orders = MySchoolServiceOrderSerializer(many=True)
    ordersTotalCount = serializers.IntegerField()
