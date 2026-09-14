from drf_spectacular.utils import extend_schema, extend_schema_view
from rest_framework import serializers

from apps.payments.admin_api import filter_queryset_by_param, paginated_list_response
from apps.payments.choices import PaymentProductType, PaymentProvider
from apps.payments.models import PaymentCommissionPolicy, PaymentProviderFeePolicy
from apps.payments.selectors.catalog import (
    get_all_commission_policies,
    get_all_provider_fee_policies,
)

from ..serializers.queries import (
    CommissionPolicyListQuerySerializer,
    ProviderFeePolicyListQuerySerializer,
)
from .admin_base import (
    ImmutableCodeUpdateMixin,
    PaymentAdminListCreateAPIView,
    PaymentAdminRetrieveUpdateAPIView,
)


class PaymentAdminCommissionPolicySerializer(serializers.ModelSerializer):
    productType = serializers.CharField(source="product_type", allow_blank=True)
    sourceType = serializers.CharField(source="source_type", allow_blank=True)
    sourceId = serializers.CharField(source="source_id", allow_blank=True)
    fixedFeeAmount = serializers.IntegerField(source="fixed_fee_amount")
    minFeeAmount = serializers.IntegerField(source="min_fee_amount")
    maxFeeAmount = serializers.IntegerField(source="max_fee_amount", allow_null=True)
    startsAt = serializers.DateTimeField(source="starts_at")
    endsAt = serializers.DateTimeField(source="ends_at", allow_null=True)
    isActive = serializers.BooleanField(source="is_active")
    createdAt = serializers.DateTimeField(source="created_at")
    updatedAt = serializers.DateTimeField(source="updated_at")

    class Meta:
        model = PaymentCommissionPolicy
        fields = (
            "uuid",
            "code",
            "name",
            "productType",
            "sourceType",
            "sourceId",
            "rate",
            "fixedFeeAmount",
            "minFeeAmount",
            "maxFeeAmount",
            "currency",
            "priority",
            "startsAt",
            "endsAt",
            "isActive",
            "metadata",
            "createdAt",
            "updatedAt",
        )


class PaymentAdminCommissionPolicyWriteSerializer(
    ImmutableCodeUpdateMixin,
    serializers.ModelSerializer,
):
    productType = serializers.ChoiceField(
        source="product_type",
        choices=PaymentProductType.choices,
        allow_blank=True,
        required=False,
    )
    sourceType = serializers.CharField(source="source_type", allow_blank=True, required=False)
    sourceId = serializers.CharField(source="source_id", allow_blank=True, required=False)
    fixedFeeAmount = serializers.IntegerField(
        source="fixed_fee_amount",
        min_value=0,
        required=False,
    )
    minFeeAmount = serializers.IntegerField(
        source="min_fee_amount",
        min_value=0,
        required=False,
    )
    maxFeeAmount = serializers.IntegerField(
        source="max_fee_amount",
        min_value=0,
        allow_null=True,
        required=False,
    )
    startsAt = serializers.DateTimeField(source="starts_at", required=False)
    endsAt = serializers.DateTimeField(source="ends_at", allow_null=True, required=False)
    isActive = serializers.BooleanField(source="is_active", required=False)

    class Meta:
        model = PaymentCommissionPolicy
        fields = (
            "code",
            "name",
            "productType",
            "sourceType",
            "sourceId",
            "rate",
            "fixedFeeAmount",
            "minFeeAmount",
            "maxFeeAmount",
            "currency",
            "priority",
            "startsAt",
            "endsAt",
            "isActive",
            "metadata",
        )
        extra_kwargs = {
            "rate": {"required": False},
            "currency": {"required": False},
            "priority": {"required": False, "min_value": 0},
            "metadata": {"required": False},
        }

    def validate_code(self, value: str) -> str:
        return value.strip().lower()


class PaymentAdminProviderFeePolicySerializer(serializers.ModelSerializer):
    productType = serializers.CharField(source="product_type", allow_blank=True)
    sourceType = serializers.CharField(source="source_type", allow_blank=True)
    sourceId = serializers.CharField(source="source_id", allow_blank=True)
    fixedFeeAmount = serializers.IntegerField(source="fixed_fee_amount")
    minFeeAmount = serializers.IntegerField(source="min_fee_amount")
    maxFeeAmount = serializers.IntegerField(source="max_fee_amount", allow_null=True)
    startsAt = serializers.DateTimeField(source="starts_at")
    endsAt = serializers.DateTimeField(source="ends_at", allow_null=True)
    isActive = serializers.BooleanField(source="is_active")
    createdAt = serializers.DateTimeField(source="created_at")
    updatedAt = serializers.DateTimeField(source="updated_at")

    class Meta:
        model = PaymentProviderFeePolicy
        fields = (
            "uuid",
            "code",
            "name",
            "provider",
            "productType",
            "sourceType",
            "sourceId",
            "rate",
            "fixedFeeAmount",
            "minFeeAmount",
            "maxFeeAmount",
            "currency",
            "priority",
            "startsAt",
            "endsAt",
            "isActive",
            "metadata",
            "createdAt",
            "updatedAt",
        )


class PaymentAdminProviderFeePolicyWriteSerializer(
    ImmutableCodeUpdateMixin,
    serializers.ModelSerializer,
):
    provider = serializers.ChoiceField(choices=PaymentProvider.choices, required=False)
    productType = serializers.ChoiceField(
        source="product_type",
        choices=PaymentProductType.choices,
        allow_blank=True,
        required=False,
    )
    sourceType = serializers.CharField(source="source_type", allow_blank=True, required=False)
    sourceId = serializers.CharField(source="source_id", allow_blank=True, required=False)
    fixedFeeAmount = serializers.IntegerField(
        source="fixed_fee_amount",
        min_value=0,
        required=False,
    )
    minFeeAmount = serializers.IntegerField(
        source="min_fee_amount",
        min_value=0,
        required=False,
    )
    maxFeeAmount = serializers.IntegerField(
        source="max_fee_amount",
        min_value=0,
        allow_null=True,
        required=False,
    )
    startsAt = serializers.DateTimeField(source="starts_at", required=False)
    endsAt = serializers.DateTimeField(source="ends_at", allow_null=True, required=False)
    isActive = serializers.BooleanField(source="is_active", required=False)

    class Meta:
        model = PaymentProviderFeePolicy
        fields = (
            "code",
            "name",
            "provider",
            "productType",
            "sourceType",
            "sourceId",
            "rate",
            "fixedFeeAmount",
            "minFeeAmount",
            "maxFeeAmount",
            "currency",
            "priority",
            "startsAt",
            "endsAt",
            "isActive",
            "metadata",
        )
        extra_kwargs = {
            "rate": {"required": False},
            "currency": {"required": False},
            "priority": {"required": False, "min_value": 0},
            "metadata": {"required": False},
        }

    def validate_code(self, value: str) -> str:
        return value.strip().lower()


@extend_schema_view(
    get=extend_schema(responses=paginated_list_response(PaymentAdminCommissionPolicySerializer)),
)
class PaymentAdminCommissionPolicyListCreateView(PaymentAdminListCreateAPIView):
    read_serializer_class = PaymentAdminCommissionPolicySerializer
    write_serializer_class = PaymentAdminCommissionPolicyWriteSerializer

    query_serializer_class = CommissionPolicyListQuerySerializer

    def get_queryset(self):
        queryset = get_all_commission_policies()
        queryset = filter_queryset_by_param(
            queryset,
            self.query,
            param="productType",
            field="product_type",
        )
        queryset = filter_queryset_by_param(
            queryset,
            self.query,
            param="sourceType",
            field="source_type",
        )
        is_active = self.query.get("isActive")
        if is_active in {"true", "false"}:
            queryset = queryset.filter(is_active=is_active == "true")
        code = self.query.get("code")
        if code:
            queryset = queryset.filter(code__icontains=code)
        return queryset


class PaymentAdminCommissionPolicyDetailView(PaymentAdminRetrieveUpdateAPIView):
    queryset = get_all_commission_policies()
    read_serializer_class = PaymentAdminCommissionPolicySerializer
    write_serializer_class = PaymentAdminCommissionPolicyWriteSerializer
    lookup_url_kwarg = "policy_uuid"


@extend_schema_view(
    get=extend_schema(responses=paginated_list_response(PaymentAdminProviderFeePolicySerializer)),
)
class PaymentAdminProviderFeePolicyListCreateView(PaymentAdminListCreateAPIView):
    read_serializer_class = PaymentAdminProviderFeePolicySerializer
    write_serializer_class = PaymentAdminProviderFeePolicyWriteSerializer

    query_serializer_class = ProviderFeePolicyListQuerySerializer

    def get_queryset(self):
        queryset = get_all_provider_fee_policies()
        queryset = filter_queryset_by_param(
            queryset,
            self.query,
            param="provider",
            field="provider",
        )
        queryset = filter_queryset_by_param(
            queryset,
            self.query,
            param="productType",
            field="product_type",
        )
        queryset = filter_queryset_by_param(
            queryset,
            self.query,
            param="sourceType",
            field="source_type",
        )
        is_active = self.query.get("isActive")
        if is_active in {"true", "false"}:
            queryset = queryset.filter(is_active=is_active == "true")
        code = self.query.get("code")
        if code:
            queryset = queryset.filter(code__icontains=code)
        return queryset


class PaymentAdminProviderFeePolicyDetailView(PaymentAdminRetrieveUpdateAPIView):
    queryset = get_all_provider_fee_policies()
    read_serializer_class = PaymentAdminProviderFeePolicySerializer
    write_serializer_class = PaymentAdminProviderFeePolicyWriteSerializer
    lookup_url_kwarg = "policy_uuid"
