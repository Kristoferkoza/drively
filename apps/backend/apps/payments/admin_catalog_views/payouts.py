from rest_framework import serializers

from apps.payments.admin_api import filter_queryset_by_param
from apps.payments.choices import PaymentPayoutStatus
from apps.payments.models import PaymentPayout, PaymentSellerAccount

from .base import (
    PaymentAdminListCreateAPIView,
    PaymentAdminRetrieveUpdateAPIView,
)


class PaymentAdminPayoutSerializer(serializers.ModelSerializer):
    sellerAccountUuid = serializers.UUIDField(source="seller_account.uuid")
    sellerName = serializers.CharField(source="seller_account.display_name")
    sellerSourceType = serializers.CharField(source="seller_account.source_type")
    sellerSourceId = serializers.CharField(source="seller_account.source_id")
    periodStart = serializers.DateField(source="period_start")
    periodEnd = serializers.DateField(source="period_end")
    grossAmount = serializers.IntegerField(source="gross_amount")
    platformFeeAmount = serializers.IntegerField(source="platform_fee_amount")
    providerFeeAmount = serializers.IntegerField(source="provider_fee_amount")
    sellerAmount = serializers.IntegerField(source="seller_amount")
    payoutAmount = serializers.IntegerField(source="payout_amount")
    payoutReference = serializers.CharField(source="payout_reference", allow_blank=True)
    scheduledAt = serializers.DateTimeField(source="scheduled_at", allow_null=True)
    paidAt = serializers.DateTimeField(source="paid_at", allow_null=True)
    createdAt = serializers.DateTimeField(source="created_at")
    updatedAt = serializers.DateTimeField(source="updated_at")

    class Meta:
        model = PaymentPayout
        fields = (
            "uuid",
            "sellerAccountUuid",
            "sellerName",
            "sellerSourceType",
            "sellerSourceId",
            "status",
            "periodStart",
            "periodEnd",
            "grossAmount",
            "platformFeeAmount",
            "providerFeeAmount",
            "sellerAmount",
            "payoutAmount",
            "currency",
            "payoutReference",
            "scheduledAt",
            "paidAt",
            "notes",
            "metadata",
            "createdAt",
            "updatedAt",
        )


class PaymentAdminPayoutWriteSerializer(serializers.ModelSerializer):
    sellerAccountUuid = serializers.UUIDField(write_only=True)
    status = serializers.ChoiceField(choices=PaymentPayoutStatus.choices, required=False)
    periodStart = serializers.DateField(source="period_start")
    periodEnd = serializers.DateField(source="period_end")
    grossAmount = serializers.IntegerField(source="gross_amount", min_value=0, required=False)
    platformFeeAmount = serializers.IntegerField(
        source="platform_fee_amount",
        min_value=0,
        required=False,
    )
    providerFeeAmount = serializers.IntegerField(
        source="provider_fee_amount",
        min_value=0,
        required=False,
    )
    sellerAmount = serializers.IntegerField(source="seller_amount", min_value=0, required=False)
    payoutAmount = serializers.IntegerField(source="payout_amount", min_value=0, required=False)
    payoutReference = serializers.CharField(
        source="payout_reference",
        allow_blank=True,
        required=False,
    )
    scheduledAt = serializers.DateTimeField(source="scheduled_at", allow_null=True, required=False)
    paidAt = serializers.DateTimeField(source="paid_at", allow_null=True, required=False)

    class Meta:
        model = PaymentPayout
        fields = (
            "sellerAccountUuid",
            "status",
            "periodStart",
            "periodEnd",
            "grossAmount",
            "platformFeeAmount",
            "providerFeeAmount",
            "sellerAmount",
            "payoutAmount",
            "currency",
            "payoutReference",
            "scheduledAt",
            "paidAt",
            "notes",
            "metadata",
        )
        extra_kwargs = {
            "currency": {"required": False},
            "notes": {"required": False, "allow_blank": True},
            "metadata": {"required": False},
        }

    def validate_sellerAccountUuid(self, value):
        if not PaymentSellerAccount.objects.filter(uuid=value).exists():
            raise serializers.ValidationError("Nie znaleziono konta sprzedającego.")
        return value

    def validate(self, attrs):
        seller_account_uuid = attrs.pop("sellerAccountUuid", None)
        if seller_account_uuid:
            attrs["seller_account"] = PaymentSellerAccount.objects.get(uuid=seller_account_uuid)
        period_start = attrs.get("period_start")
        period_end = attrs.get("period_end")
        if self.instance is not None:
            period_start = period_start or self.instance.period_start
            period_end = period_end or self.instance.period_end
        if period_start and period_end and period_end < period_start:
            raise serializers.ValidationError(
                {"periodEnd": "Koniec okresu nie może być wcześniejszy niż początek."}
            )
        return attrs


class PaymentAdminPayoutListCreateView(PaymentAdminListCreateAPIView):
    read_serializer_class = PaymentAdminPayoutSerializer
    write_serializer_class = PaymentAdminPayoutWriteSerializer

    def get_queryset(self):
        queryset = PaymentPayout.objects.select_related("seller_account")
        queryset = filter_queryset_by_param(
            queryset,
            self.request,
            param="status",
            field="status",
        )
        seller_account_uuid = self.request.query_params.get("sellerAccountUuid")
        if seller_account_uuid:
            queryset = queryset.filter(seller_account__uuid=seller_account_uuid)
        source_type = self.request.query_params.get("sourceType")
        if source_type:
            queryset = queryset.filter(seller_account__source_type=source_type)
        return queryset.order_by("-period_end", "-created_at")[: self.get_limit()]


class PaymentAdminPayoutDetailView(PaymentAdminRetrieveUpdateAPIView):
    queryset = PaymentPayout.objects.select_related("seller_account")
    read_serializer_class = PaymentAdminPayoutSerializer
    write_serializer_class = PaymentAdminPayoutWriteSerializer
    lookup_url_kwarg = "payout_uuid"
