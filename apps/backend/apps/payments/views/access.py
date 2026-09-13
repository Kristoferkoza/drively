from drf_spectacular.utils import extend_schema
from rest_framework import generics
from rest_framework.response import Response
from rest_framework.views import APIView

from ..selectors.access import get_user_entitlements
from ..serializers import (
    PaymentAccessSummaryResponseSerializer,
    PaymentEntitlementSerializer,
    serialize_payment_access_summary,
)


class PaymentEntitlementListView(generics.ListAPIView):
    serializer_class = PaymentEntitlementSerializer

    def get_queryset(self):
        return get_user_entitlements(self.request.user)


@extend_schema(responses=PaymentAccessSummaryResponseSerializer)
class PaymentAccessSummaryView(APIView):

    def get(self, request):
        serializer = PaymentAccessSummaryResponseSerializer(
            serialize_payment_access_summary(request.user)
        )
        return Response(serializer.data)
