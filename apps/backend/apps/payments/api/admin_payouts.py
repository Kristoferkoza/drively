from drf_spectacular.utils import extend_schema, extend_schema_view
from rest_framework import serializers

from apps.common.column_ceilings import INTEGER_CEILING
from apps.payments.admin_api import filter_queryset_by_param, paginated_list_response
from apps.payments.choices import PaymentPayoutStatus, PaymentProviderEventType
from apps.payments.events import field_changes
from apps.payments.models import PaymentPayout
from apps.payments.selectors.catalog import get_all_payouts, get_seller_account_by_uuid
from apps.payments.settlements import link_payout_checkout_sessions

from ..serializers.queries import PayoutListQuerySerializer
from .admin_base import (
    OperatorAuditMixin,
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
    checkoutSessionUuids = serializers.ManyRelatedField(
        child_relation=serializers.SlugRelatedField(slug_field="uuid", read_only=True),
        source="checkout_sessions",
        read_only=True,
    )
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
            "checkoutSessionUuids",
            "notes",
            "metadata",
            "createdAt",
            "updatedAt",
        )


# What a paid-out payout no longer changes: the money left, so its record stays as it was.
PAID_PAYOUT_FROZEN_FIELDS = {
    "status": "status",
    "seller_account": "sellerAccountUuid",
    "period_start": "periodStart",
    "period_end": "periodEnd",
    "gross_amount": "grossAmount",
    "platform_fee_amount": "platformFeeAmount",
    "provider_fee_amount": "providerFeeAmount",
    "seller_amount": "sellerAmount",
    "payout_amount": "payoutAmount",
    "currency": "currency",
    "paid_at": "paidAt",
}


class PaymentAdminPayoutWriteSerializer(OperatorAuditMixin, serializers.ModelSerializer):
    audit_event_type = PaymentProviderEventType.PAYOUT_CHANGED

    sellerAccountUuid = serializers.UUIDField(write_only=True)
    status = serializers.ChoiceField(choices=PaymentPayoutStatus.choices, required=False)
    periodStart = serializers.DateField(source="period_start")
    periodEnd = serializers.DateField(source="period_end")
    grossAmount = serializers.IntegerField(
        source="gross_amount", min_value=0, max_value=INTEGER_CEILING, required=False
    )
    platformFeeAmount = serializers.IntegerField(
        source="platform_fee_amount",
        min_value=0,
        max_value=INTEGER_CEILING,
        required=False,
    )
    providerFeeAmount = serializers.IntegerField(
        source="provider_fee_amount",
        min_value=0,
        max_value=INTEGER_CEILING,
        required=False,
    )
    sellerAmount = serializers.IntegerField(
        source="seller_amount", min_value=0, max_value=INTEGER_CEILING, required=False
    )
    payoutAmount = serializers.IntegerField(
        source="payout_amount", min_value=0, max_value=INTEGER_CEILING, required=False
    )
    payoutReference = serializers.CharField(
        source="payout_reference",
        max_length=120,
        allow_blank=True,
        required=False,
    )
    scheduledAt = serializers.DateTimeField(source="scheduled_at", allow_null=True, required=False)
    paidAt = serializers.DateTimeField(source="paid_at", allow_null=True, required=False)
    # The sales the operator's report settles; left out, a new payout takes its period's sales.
    checkoutSessionUuids = serializers.ListField(
        child=serializers.UUIDField(), required=False, write_only=True
    )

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
            "checkoutSessionUuids",
            "notes",
            "metadata",
        )
        extra_kwargs = {
            "currency": {"required": False},
            "notes": {"required": False, "allow_blank": True},
            "metadata": {"required": False},
        }

    def validate_sellerAccountUuid(self, value):
        if get_seller_account_by_uuid(value) is None:
            raise serializers.ValidationError(
                "Nie znaleziono konta sprzedającego.", code="seller_account_not_found"
            )
        return value

    def validate(self, attrs):
        seller_account_uuid = attrs.pop("sellerAccountUuid", None)
        if seller_account_uuid:
            attrs["seller_account"] = get_seller_account_by_uuid(seller_account_uuid)
        self.checkout_session_uuids = attrs.pop("checkoutSessionUuids", None)
        # A payout moved to another seller cannot keep the previous seller's sales.
        self.relinks_checkout_sessions = (
            self.instance is None
            or self.checkout_session_uuids is not None
            or attrs.get("seller_account", self.instance.seller_account)
            != self.instance.seller_account
        )
        period_start = attrs.get("period_start")
        period_end = attrs.get("period_end")
        if self.instance is not None:
            period_start = period_start or self.instance.period_start
            period_end = period_end or self.instance.period_end
        if self.instance is not None and self.instance.status == PaymentPayoutStatus.PAID:
            for field, name in PAID_PAYOUT_FROZEN_FIELDS.items():
                if field in attrs and attrs[field] != getattr(self.instance, field):
                    raise serializers.ValidationError(
                        {
                            name: "Wypłacona wypłata nie zmienia już kwot, konta, okresu ani statusu."
                        },
                        code="payout_paid_is_final",
                    )
            if self.checkout_session_uuids is not None and set(self.checkout_session_uuids) != set(
                self.instance.checkout_sessions.values_list("uuid", flat=True)
            ):
                raise serializers.ValidationError(
                    {
                        "checkoutSessionUuids": "Wypłacona wypłata nie zmienia już swoich transakcji."
                    },
                    code="payout_paid_is_final",
                )
        if period_start and period_end and period_end < period_start:
            raise serializers.ValidationError(
                {"periodEnd": "Koniec okresu nie może być wcześniejszy niż początek."},
                code="period_end_before_start",
            )
        return attrs

    def write_related(self, instance) -> dict:
        if not self.relinks_checkout_sessions:
            return {}
        before = sorted(
            str(uuid) for uuid in instance.checkout_sessions.values_list("uuid", flat=True)
        )
        after = link_payout_checkout_sessions(instance, self.checkout_session_uuids)
        return field_changes(
            before={"checkoutSessionUuids": before}, after={"checkoutSessionUuids": after}
        )


@extend_schema_view(
    get=extend_schema(responses=paginated_list_response(PaymentAdminPayoutSerializer)),
)
class PaymentAdminPayoutListCreateView(PaymentAdminListCreateAPIView):
    read_serializer_class = PaymentAdminPayoutSerializer
    write_serializer_class = PaymentAdminPayoutWriteSerializer

    query_serializer_class = PayoutListQuerySerializer

    def get_queryset(self):
        queryset = get_all_payouts()
        queryset = filter_queryset_by_param(
            queryset,
            self.query,
            param="status",
            field="status",
        )
        seller_account_uuid = self.query.get("sellerAccountUuid")
        if seller_account_uuid:
            queryset = queryset.filter(seller_account__uuid=seller_account_uuid)
        source_type = self.query.get("sourceType")
        if source_type:
            queryset = queryset.filter(seller_account__source_type=source_type)
        return queryset.order_by("-period_end", "-created_at")


class PaymentAdminPayoutDetailView(PaymentAdminRetrieveUpdateAPIView):
    queryset = get_all_payouts()
    read_serializer_class = PaymentAdminPayoutSerializer
    write_serializer_class = PaymentAdminPayoutWriteSerializer
    lookup_url_kwarg = "payout_uuid"
