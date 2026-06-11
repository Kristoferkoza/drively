from rest_framework import generics
from rest_framework.permissions import IsAdminUser

from apps.payments.admin_api import filter_queryset_by_param, get_payment_admin_list_limit
from apps.payments.models import PaymentPromotionRedemption

from .serializers import PaymentAdminPromotionRedemptionSerializer


class PaymentAdminPromotionRedemptionListView(generics.ListAPIView):
    permission_classes = (IsAdminUser,)
    serializer_class = PaymentAdminPromotionRedemptionSerializer

    def get_queryset(self):
        queryset = (
            PaymentPromotionRedemption.objects.select_related(
                "promotion_code",
                "user",
                "checkout_session",
                "bonus_entitlement",
            )
            .order_by("-created_at")
        )
        queryset = filter_queryset_by_param(
            queryset,
            self.request,
            param="status",
            field="status",
        )
        promotion_code = self.request.query_params.get("promotionCode")
        if promotion_code:
            queryset = queryset.filter(
                promotion_code__code__icontains=promotion_code.strip().upper()
            )
        user_email = self.request.query_params.get("userEmail")
        if user_email:
            queryset = queryset.filter(user__email__icontains=user_email)
        return queryset[: get_payment_admin_list_limit(self.request)]
