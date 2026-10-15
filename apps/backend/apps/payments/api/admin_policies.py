from drf_spectacular.utils import extend_schema, extend_schema_view
from rest_framework import serializers

from apps.common.column_ceilings import INTEGER_CEILING
from apps.payments.admin_api import (
    filter_queryset_by_active,
    filter_queryset_by_param,
    paginated_list_response,
)
from apps.payments.choices import PaymentProductType, PaymentProvider
from apps.payments.models import PaymentCommissionPolicy, PaymentProviderFeePolicy
from apps.payments.selectors.catalog import (
    get_all_commission_policies,
    get_all_provider_fee_policies,
)

from ..serializers.base import ActivationWindowSerializer
from ..serializers.queries import (
    CommissionPolicyListQuerySerializer,
    ProviderFeePolicyListQuerySerializer,
)
from .admin_base import (
    ImmutableCodeUpdateMixin,
    LowercaseCodeMixin,
    PaymentAdminListCreateAPIView,
    PaymentAdminRetrieveUpdateAPIView,
)

# The fee terms both policy kinds share, in the order both payloads list them.
_POLICY_TERMS = (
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


class _PolicySerializer(ActivationWindowSerializer):
    productType = serializers.CharField(source="product_type", allow_blank=True)
    sourceType = serializers.CharField(source="source_type", allow_blank=True)
    sourceId = serializers.CharField(source="source_id", allow_blank=True)
    fixedFeeAmount = serializers.IntegerField(source="fixed_fee_amount")
    minFeeAmount = serializers.IntegerField(source="min_fee_amount")
    maxFeeAmount = serializers.IntegerField(source="max_fee_amount", allow_null=True)


class PaymentAdminCommissionPolicySerializer(_PolicySerializer):
    class Meta:
        model = PaymentCommissionPolicy
        fields = ("uuid", "code", "name", *_POLICY_TERMS, "createdAt", "updatedAt")


class PaymentAdminProviderFeePolicySerializer(_PolicySerializer):
    class Meta:
        model = PaymentProviderFeePolicy
        fields = ("uuid", "code", "name", "provider", *_POLICY_TERMS, "createdAt", "updatedAt")


class _PolicyWriteSerializer(
    ImmutableCodeUpdateMixin,
    LowercaseCodeMixin,
    serializers.ModelSerializer,
):
    productType = serializers.ChoiceField(
        source="product_type",
        choices=PaymentProductType.choices,
        allow_blank=True,
        required=False,
    )
    sourceType = serializers.CharField(
        source="source_type", max_length=60, allow_blank=True, required=False
    )
    sourceId = serializers.CharField(
        source="source_id", max_length=120, allow_blank=True, required=False
    )
    fixedFeeAmount = serializers.IntegerField(
        source="fixed_fee_amount",
        min_value=0,
        max_value=INTEGER_CEILING,
        required=False,
    )
    minFeeAmount = serializers.IntegerField(
        source="min_fee_amount",
        min_value=0,
        max_value=INTEGER_CEILING,
        required=False,
    )
    maxFeeAmount = serializers.IntegerField(
        source="max_fee_amount",
        min_value=0,
        max_value=INTEGER_CEILING,
        allow_null=True,
        required=False,
    )
    startsAt = serializers.DateTimeField(source="starts_at", required=False)
    endsAt = serializers.DateTimeField(source="ends_at", allow_null=True, required=False)
    isActive = serializers.BooleanField(source="is_active", required=False)

    class Meta:
        extra_kwargs = {
            "rate": {"required": False},
            "currency": {"required": False},
            "priority": {"required": False, "min_value": 0},
            "metadata": {"required": False},
        }


class PaymentAdminCommissionPolicyWriteSerializer(_PolicyWriteSerializer):
    class Meta(_PolicyWriteSerializer.Meta):
        model = PaymentCommissionPolicy
        fields = ("code", "name", *_POLICY_TERMS)


class PaymentAdminProviderFeePolicyWriteSerializer(_PolicyWriteSerializer):
    provider = serializers.ChoiceField(choices=PaymentProvider.choices, required=False)

    class Meta(_PolicyWriteSerializer.Meta):
        model = PaymentProviderFeePolicy
        fields = ("code", "name", "provider", *_POLICY_TERMS)


def _filter_policies(queryset, query):
    queryset = filter_queryset_by_param(queryset, query, param="productType", field="product_type")
    queryset = filter_queryset_by_param(queryset, query, param="sourceType", field="source_type")
    queryset = filter_queryset_by_active(queryset, query)
    return filter_queryset_by_param(queryset, query, param="code", field="code__icontains")


@extend_schema_view(
    get=extend_schema(responses=paginated_list_response(PaymentAdminCommissionPolicySerializer)),
)
class PaymentAdminCommissionPolicyListCreateView(PaymentAdminListCreateAPIView):
    read_serializer_class = PaymentAdminCommissionPolicySerializer
    write_serializer_class = PaymentAdminCommissionPolicyWriteSerializer

    query_serializer_class = CommissionPolicyListQuerySerializer

    def get_queryset(self):
        return _filter_policies(get_all_commission_policies(), self.query)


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
            queryset, self.query, param="provider", field="provider"
        )
        return _filter_policies(queryset, self.query)


class PaymentAdminProviderFeePolicyDetailView(PaymentAdminRetrieveUpdateAPIView):
    queryset = get_all_provider_fee_policies()
    read_serializer_class = PaymentAdminProviderFeePolicySerializer
    write_serializer_class = PaymentAdminProviderFeePolicyWriteSerializer
    lookup_url_kwarg = "policy_uuid"
