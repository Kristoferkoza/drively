from drf_spectacular.utils import extend_schema, extend_schema_view
from rest_framework import serializers

from apps.common.column_ceilings import SMALL_INTEGER_CEILING
from apps.payments.admin_api import (
    filter_queryset_by_active,
    filter_queryset_by_param,
    paginated_list_response,
)
from apps.payments.choices import PaymentBillingPeriod
from apps.payments.models import PaymentPrice
from apps.payments.selectors.catalog import get_all_prices, get_product_by_code

from ..serializers.queries import PriceListQuerySerializer
from .admin_base import (
    ImmutableCodeUpdateMixin,
    LowercaseCodeMixin,
    PaymentAdminListCreateAPIView,
    PaymentAdminRetrieveUpdateAPIView,
)


class PaymentAdminPriceSerializer(serializers.ModelSerializer):
    productCode = serializers.CharField(source="product.code")
    productName = serializers.CharField(source="product.name")
    billingPeriod = serializers.CharField(source="billing_period")
    durationDays = serializers.IntegerField(source="duration_days", allow_null=True)
    platformCommissionRate = serializers.DecimalField(
        source="platform_commission_rate",
        max_digits=5,
        decimal_places=2,
        coerce_to_string=False,
    )
    isActive = serializers.BooleanField(source="is_active")
    sortOrder = serializers.IntegerField(source="sort_order")
    createdAt = serializers.DateTimeField(source="created_at")
    updatedAt = serializers.DateTimeField(source="updated_at")

    class Meta:
        model = PaymentPrice
        fields = (
            "uuid",
            "productCode",
            "productName",
            "code",
            "label",
            "amount",
            "currency",
            "billingPeriod",
            "durationDays",
            "platformCommissionRate",
            "isActive",
            "sortOrder",
            "metadata",
            "createdAt",
            "updatedAt",
        )


class PaymentAdminPriceWriteSerializer(
    ImmutableCodeUpdateMixin,
    LowercaseCodeMixin,
    serializers.ModelSerializer,
):
    productCode = serializers.CharField(write_only=True)
    billingPeriod = serializers.ChoiceField(
        source="billing_period",
        choices=PaymentBillingPeriod.choices,
        required=False,
    )
    durationDays = serializers.IntegerField(
        source="duration_days",
        min_value=1,
        max_value=SMALL_INTEGER_CEILING,
        allow_null=True,
        required=False,
    )
    platformCommissionRate = serializers.DecimalField(
        source="platform_commission_rate",
        max_digits=5,
        decimal_places=2,
        coerce_to_string=False,
    )
    isActive = serializers.BooleanField(source="is_active", required=False)
    sortOrder = serializers.IntegerField(
        source="sort_order", min_value=0, max_value=SMALL_INTEGER_CEILING, required=False
    )

    class Meta:
        model = PaymentPrice
        fields = (
            "productCode",
            "code",
            "label",
            "amount",
            "currency",
            "billingPeriod",
            "durationDays",
            "platformCommissionRate",
            "isActive",
            "sortOrder",
            "metadata",
        )
        extra_kwargs = {
            "amount": {"min_value": 0},
            "currency": {"required": False},
            "metadata": {"required": False},
        }

    def validate_productCode(self, value: str) -> str:
        if get_product_by_code(value) is None:
            raise serializers.ValidationError(
                "Nie znaleziono produktu o podanym kodzie.", code="product_not_found"
            )
        return value

    def validate(self, attrs):
        product_code = attrs.pop("productCode", None)
        if product_code:
            attrs["product"] = get_product_by_code(product_code)
        return attrs


@extend_schema_view(
    get=extend_schema(responses=paginated_list_response(PaymentAdminPriceSerializer)),
)
class PaymentAdminPriceListCreateView(PaymentAdminListCreateAPIView):
    read_serializer_class = PaymentAdminPriceSerializer
    write_serializer_class = PaymentAdminPriceWriteSerializer

    query_serializer_class = PriceListQuerySerializer

    def get_queryset(self):
        queryset = get_all_prices().order_by(
            "product__product_type",
            "sort_order",
            "amount",
        )
        queryset = filter_queryset_by_param(
            queryset,
            self.query,
            param="productCode",
            field="product__code",
        )
        queryset = filter_queryset_by_param(
            queryset,
            self.query,
            param="billingPeriod",
            field="billing_period",
        )
        queryset = filter_queryset_by_active(queryset, self.query)
        return filter_queryset_by_param(queryset, self.query, param="code", field="code__icontains")


class PaymentAdminPriceDetailView(PaymentAdminRetrieveUpdateAPIView):
    queryset = get_all_prices()
    read_serializer_class = PaymentAdminPriceSerializer
    write_serializer_class = PaymentAdminPriceWriteSerializer
    lookup_url_kwarg = "price_uuid"
