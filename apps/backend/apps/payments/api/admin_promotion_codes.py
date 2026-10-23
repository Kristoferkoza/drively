from drf_spectacular.utils import extend_schema, extend_schema_view

from apps.payments.admin_api import (
    filter_queryset_by_active,
    filter_queryset_by_param,
    paginated_list_response,
)
from apps.payments.selectors.promotions import get_all_promotion_codes

from ..serializers.admin_promotions import (
    PaymentAdminPromotionCodeSerializer,
    PaymentAdminPromotionCodeWriteSerializer,
)
from ..serializers.queries import PromotionCodeListQuerySerializer
from .admin_base import PaymentAdminListCreateAPIView, PaymentAdminRetrieveUpdateAPIView


@extend_schema_view(
    get=extend_schema(responses=paginated_list_response(PaymentAdminPromotionCodeSerializer)),
)
class PaymentAdminPromotionCodeListCreateView(PaymentAdminListCreateAPIView):
    read_serializer_class = PaymentAdminPromotionCodeSerializer
    write_serializer_class = PaymentAdminPromotionCodeWriteSerializer

    query_serializer_class = PromotionCodeListQuerySerializer

    def get_queryset(self):
        queryset = get_all_promotion_codes().order_by("code")
        queryset = filter_queryset_by_active(queryset, self.query)
        code = self.query.get("code")
        if code:
            queryset = queryset.filter(code__icontains=code.strip().upper())
        queryset = filter_queryset_by_param(
            queryset,
            self.query,
            param="discountType",
            field="discount_type",
        )
        queryset = filter_queryset_by_param(
            queryset,
            self.query,
            param="productType",
            field="applies_to_product_type",
        )
        return filter_queryset_by_param(
            queryset,
            self.query,
            param="sourceType",
            field="source_type",
        )


class PaymentAdminPromotionCodeDetailView(PaymentAdminRetrieveUpdateAPIView):
    queryset = get_all_promotion_codes()
    read_serializer_class = PaymentAdminPromotionCodeSerializer
    write_serializer_class = PaymentAdminPromotionCodeWriteSerializer
    lookup_url_kwarg = "promotion_uuid"
