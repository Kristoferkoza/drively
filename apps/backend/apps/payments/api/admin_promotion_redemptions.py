from drf_spectacular.utils import extend_schema
from rest_framework import generics

from apps.payments.admin_api import (
    PaymentAdminListMixin,
    filter_queryset_by_param,
    paginated_list_response,
)
from apps.payments.permissions import IsPaymentAdmin
from apps.payments.selectors.promotions import get_all_promotion_redemptions

from ..serializers.admin_promotions import PaymentAdminPromotionRedemptionSerializer
from ..serializers.queries import PromotionRedemptionListQuerySerializer


@extend_schema(responses=paginated_list_response(PaymentAdminPromotionRedemptionSerializer))
class PaymentAdminPromotionRedemptionListView(PaymentAdminListMixin, generics.ListAPIView):
    permission_classes = (IsPaymentAdmin,)
    serializer_class = PaymentAdminPromotionRedemptionSerializer

    query_serializer_class = PromotionRedemptionListQuerySerializer

    def get_queryset(self):
        queryset = get_all_promotion_redemptions().order_by("-created_at")
        queryset = filter_queryset_by_param(
            queryset,
            self.query,
            param="status",
            field="status",
        )
        promotion_code = self.query.get("promotionCode")
        if promotion_code:
            queryset = queryset.filter(
                promotion_code__code__icontains=promotion_code.strip().upper()
            )
        user_email = self.query.get("userEmail")
        if user_email:
            queryset = queryset.filter(user__email__icontains=user_email)
        return queryset
