from drf_spectacular.utils import extend_schema
from rest_framework import generics
from rest_framework.permissions import IsAuthenticated
from rest_framework.response import Response
from rest_framework.views import APIView

from ..models import PaymentEntitlement
from ..serializers import (
    PaymentAccessSummaryResponseSerializer,
    PaymentEntitlementSerializer,
    serialize_payment_access_summary,
)


class PaymentEntitlementListView(generics.ListAPIView):
    permission_classes = (IsAuthenticated,)
    serializer_class = PaymentEntitlementSerializer

    def get_queryset(self):
        return (
            PaymentEntitlement.objects.filter(user=self.request.user)
            .select_related("product", "checkout_session", "granted_by")
            .order_by("-created_at")
        )


@extend_schema(responses=PaymentAccessSummaryResponseSerializer)
class PaymentAccessSummaryView(APIView):
    permission_classes = (IsAuthenticated,)

    def get(self, request):
        serializer = PaymentAccessSummaryResponseSerializer(
            serialize_payment_access_summary(request.user)
        )
        return Response(serializer.data)
