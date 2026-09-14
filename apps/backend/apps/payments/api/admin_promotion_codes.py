from drf_spectacular.utils import extend_schema, extend_schema_view
from rest_framework import generics, status
from rest_framework.response import Response

from apps.payments.admin_api import (
    PaymentAdminListMixin,
    filter_queryset_by_param,
    paginated_list_response,
)
from apps.payments.permissions import IsPaymentAdmin
from apps.payments.selectors.promotions import get_all_promotion_codes

from ..serializers.admin_promotions import (
    PaymentAdminPromotionCodeSerializer,
    PaymentAdminPromotionCodeWriteSerializer,
)
from ..serializers.queries import PromotionCodeListQuerySerializer


@extend_schema_view(
    get=extend_schema(responses=paginated_list_response(PaymentAdminPromotionCodeSerializer)),
)
class PaymentAdminPromotionCodeListCreateView(PaymentAdminListMixin, generics.ListCreateAPIView):
    permission_classes = (IsPaymentAdmin,)

    def get_serializer_class(self):
        if self.request.method == "POST":
            return PaymentAdminPromotionCodeWriteSerializer
        return PaymentAdminPromotionCodeSerializer

    query_serializer_class = PromotionCodeListQuerySerializer

    def get_queryset(self):
        queryset = get_all_promotion_codes().order_by("code")
        is_active = self.query.get("isActive")
        if is_active == "true":
            queryset = queryset.filter(is_active=True)
        elif is_active == "false":
            queryset = queryset.filter(is_active=False)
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

    def create(self, request, *args, **kwargs):
        serializer = self.get_serializer(data=request.data)
        serializer.is_valid(raise_exception=True)
        promotion_code = serializer.save()
        response_serializer = PaymentAdminPromotionCodeSerializer(promotion_code)
        return Response(response_serializer.data, status=status.HTTP_201_CREATED)


class PaymentAdminPromotionCodeDetailView(generics.RetrieveUpdateAPIView):
    permission_classes = (IsPaymentAdmin,)
    lookup_field = "uuid"
    lookup_url_kwarg = "promotion_uuid"

    def get_serializer_class(self):
        if self.request.method in ("PUT", "PATCH"):
            return PaymentAdminPromotionCodeWriteSerializer
        return PaymentAdminPromotionCodeSerializer

    def get_queryset(self):
        return get_all_promotion_codes()

    def update(self, request, *args, **kwargs):
        partial = kwargs.pop("partial", False)
        instance = self.get_object()
        serializer = self.get_serializer(instance, data=request.data, partial=partial)
        serializer.is_valid(raise_exception=True)
        promotion_code = serializer.save()
        response_serializer = PaymentAdminPromotionCodeSerializer(promotion_code)
        return Response(response_serializer.data)
