from drf_spectacular.utils import extend_schema, extend_schema_view
from rest_framework import serializers

from apps.payments.admin_api import filter_queryset_by_param, paginated_list_response
from apps.payments.choices import PaymentAccessMode, PaymentProductType
from apps.payments.models import PaymentProduct
from apps.payments.selectors.catalog import get_all_products

from ..serializers.queries import ProductListQuerySerializer
from .admin_base import (
    ImmutableCodeUpdateMixin,
    PaymentAdminListCreateAPIView,
    PaymentAdminRetrieveUpdateAPIView,
)


class PaymentAdminProductSerializer(serializers.ModelSerializer):
    productType = serializers.CharField(source="product_type")
    accessMode = serializers.CharField(source="access_mode")
    isActive = serializers.BooleanField(source="is_active")
    priceCount = serializers.SerializerMethodField()
    createdAt = serializers.DateTimeField(source="created_at")
    updatedAt = serializers.DateTimeField(source="updated_at")

    class Meta:
        model = PaymentProduct
        fields = (
            "uuid",
            "code",
            "name",
            "description",
            "productType",
            "accessMode",
            "isActive",
            "metadata",
            "priceCount",
            "createdAt",
            "updatedAt",
        )

    def get_priceCount(self, product) -> int:
        return product.prices.count()


class PaymentAdminProductWriteSerializer(ImmutableCodeUpdateMixin, serializers.ModelSerializer):
    productType = serializers.ChoiceField(source="product_type", choices=PaymentProductType.choices)
    accessMode = serializers.ChoiceField(source="access_mode", choices=PaymentAccessMode.choices)
    isActive = serializers.BooleanField(source="is_active", required=False)

    class Meta:
        model = PaymentProduct
        fields = (
            "code",
            "name",
            "description",
            "productType",
            "accessMode",
            "isActive",
            "metadata",
        )
        extra_kwargs = {
            "description": {"required": False, "allow_blank": True},
            "metadata": {"required": False},
        }

    def validate_code(self, value: str) -> str:
        return value.strip().lower()


@extend_schema_view(
    get=extend_schema(responses=paginated_list_response(PaymentAdminProductSerializer)),
)
class PaymentAdminProductListCreateView(PaymentAdminListCreateAPIView):
    read_serializer_class = PaymentAdminProductSerializer
    write_serializer_class = PaymentAdminProductWriteSerializer

    query_serializer_class = ProductListQuerySerializer

    def get_queryset(self):
        queryset = get_all_products().order_by("product_type", "name")
        queryset = filter_queryset_by_param(
            queryset,
            self.query,
            param="productType",
            field="product_type",
        )
        queryset = filter_queryset_by_param(
            queryset,
            self.query,
            param="accessMode",
            field="access_mode",
        )
        is_active = self.query.get("isActive")
        if is_active in {"true", "false"}:
            queryset = queryset.filter(is_active=is_active == "true")
        code = self.query.get("code")
        if code:
            queryset = queryset.filter(code__icontains=code)
        return queryset


class PaymentAdminProductDetailView(PaymentAdminRetrieveUpdateAPIView):
    queryset = get_all_products()
    read_serializer_class = PaymentAdminProductSerializer
    write_serializer_class = PaymentAdminProductWriteSerializer
    lookup_url_kwarg = "product_uuid"
