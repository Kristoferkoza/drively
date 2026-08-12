from rest_framework import generics, status
from rest_framework.response import Response

from apps.payments.admin_api import filter_queryset_by_param, get_payment_admin_list_limit
from apps.payments.models import PaymentPromotionCode
from apps.payments.permissions import IsPaymentAdmin

from .serializers import (
    PaymentAdminPromotionCodeSerializer,
    PaymentAdminPromotionCodeWriteSerializer,
)


class PaymentAdminPromotionCodeListCreateView(generics.ListCreateAPIView):
    permission_classes = (IsPaymentAdmin,)

    def get_serializer_class(self):
        if self.request.method == "POST":
            return PaymentAdminPromotionCodeWriteSerializer
        return PaymentAdminPromotionCodeSerializer

    def get_queryset(self):
        queryset = (
            PaymentPromotionCode.objects.select_related(
                "applies_to_product",
                "applies_to_price",
                "bonus_product",
            )
            .prefetch_related("redemptions")
            .order_by("code")
        )
        is_active = self.request.query_params.get("isActive")
        if is_active == "true":
            queryset = queryset.filter(is_active=True)
        elif is_active == "false":
            queryset = queryset.filter(is_active=False)
        code = self.request.query_params.get("code")
        if code:
            queryset = queryset.filter(code__icontains=code.strip().upper())
        queryset = filter_queryset_by_param(
            queryset,
            self.request,
            param="discountType",
            field="discount_type",
        )
        queryset = filter_queryset_by_param(
            queryset,
            self.request,
            param="productType",
            field="applies_to_product_type",
        )
        queryset = filter_queryset_by_param(
            queryset,
            self.request,
            param="sourceType",
            field="source_type",
        )
        return queryset[: get_payment_admin_list_limit(self.request)]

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
        return PaymentPromotionCode.objects.select_related(
            "applies_to_product",
            "applies_to_price",
            "bonus_product",
        ).prefetch_related("redemptions")

    def update(self, request, *args, **kwargs):
        partial = kwargs.pop("partial", False)
        instance = self.get_object()
        serializer = self.get_serializer(instance, data=request.data, partial=partial)
        serializer.is_valid(raise_exception=True)
        promotion_code = serializer.save()
        response_serializer = PaymentAdminPromotionCodeSerializer(promotion_code)
        return Response(response_serializer.data)
