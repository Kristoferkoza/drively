from drf_spectacular.utils import extend_schema
from rest_framework import generics, status
from rest_framework.permissions import IsAuthenticated
from rest_framework.response import Response
from rest_framework.views import APIView

from ..models import PaymentPromotionRedemption
from ..serializers import (
    PaymentPromotionCodePreviewResponseSerializer,
    PaymentPromotionCodePreviewSerializer,
    PaymentPromotionCodeRedeemSerializer,
    PaymentPromotionRedemptionSerializer,
)


class PaymentPromotionRedemptionListView(generics.ListAPIView):
    permission_classes = (IsAuthenticated,)
    serializer_class = PaymentPromotionRedemptionSerializer

    def get_queryset(self):
        return (
            PaymentPromotionRedemption.objects.filter(user=self.request.user)
            .select_related(
                "promotion_code",
                "checkout_session",
                "bonus_entitlement",
            )
            .order_by("-created_at")
        )


@extend_schema(
    request=PaymentPromotionCodeRedeemSerializer,
    responses={201: PaymentPromotionRedemptionSerializer},
)
class PaymentPromotionCodeRedeemView(APIView):
    permission_classes = (IsAuthenticated,)

    def post(self, request):
        serializer = PaymentPromotionCodeRedeemSerializer(
            data=request.data,
            context={"request": request},
        )
        serializer.is_valid(raise_exception=True)
        redemption = serializer.save()
        response_serializer = PaymentPromotionRedemptionSerializer(redemption)
        return Response(response_serializer.data, status=status.HTTP_201_CREATED)


@extend_schema(
    request=PaymentPromotionCodePreviewSerializer,
    responses=PaymentPromotionCodePreviewResponseSerializer,
)
class PaymentPromotionCodePreviewView(APIView):
    permission_classes = (IsAuthenticated,)

    def post(self, request):
        serializer = PaymentPromotionCodePreviewSerializer(
            data=request.data,
            context={"request": request},
        )
        serializer.is_valid(raise_exception=True)
        preview = serializer.save()
        response_serializer = PaymentPromotionCodePreviewResponseSerializer(preview)
        return Response(response_serializer.data)
