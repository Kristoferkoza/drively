from drf_spectacular.utils import extend_schema
from rest_framework import generics, status
from rest_framework.response import Response
from rest_framework.views import APIView

from apps.common.feature_flags import MarketplaceOnlyMixin

from ..selectors.promotions import get_user_promotion_redemptions
from ..serializers import (
    PaymentPromotionCodePreviewResponseSerializer,
    PaymentPromotionCodePreviewSerializer,
    PaymentPromotionCodeRedeemSerializer,
    PaymentPromotionRedemptionSerializer,
)


class PaymentPromotionRedemptionListView(generics.ListAPIView):
    serializer_class = PaymentPromotionRedemptionSerializer

    def get_queryset(self):
        return get_user_promotion_redemptions(self.request.user)


@extend_schema(
    request=PaymentPromotionCodeRedeemSerializer,
    responses={201: PaymentPromotionRedemptionSerializer},
)
class PaymentPromotionCodeRedeemView(MarketplaceOnlyMixin, APIView):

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
class PaymentPromotionCodePreviewView(MarketplaceOnlyMixin, APIView):

    def post(self, request):
        serializer = PaymentPromotionCodePreviewSerializer(
            data=request.data,
            context={"request": request},
        )
        serializer.is_valid(raise_exception=True)
        preview = serializer.save()
        response_serializer = PaymentPromotionCodePreviewResponseSerializer(preview)
        return Response(response_serializer.data)
