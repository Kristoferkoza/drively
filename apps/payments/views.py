from rest_framework import generics, status
from rest_framework.permissions import IsAuthenticated
from rest_framework.response import Response
from rest_framework.views import APIView

from .models import PaymentCheckoutSession, PaymentEntitlement, PaymentProduct
from .serializers import (
    PaymentAccessSummaryResponseSerializer,
    PaymentCheckoutSessionCreateSerializer,
    PaymentCheckoutSessionSerializer,
    PaymentEntitlementSerializer,
    PaymentProductSerializer,
    serialize_payment_access_summary,
)


class PaymentProductListView(generics.ListAPIView):
    permission_classes = (IsAuthenticated,)
    serializer_class = PaymentProductSerializer

    def get_queryset(self):
        return (
            PaymentProduct.objects.filter(is_active=True)
            .prefetch_related("prices")
            .order_by("product_type", "name")
        )


class PaymentCheckoutSessionCreateView(APIView):
    permission_classes = (IsAuthenticated,)

    def post(self, request):
        serializer = PaymentCheckoutSessionCreateSerializer(
            data=request.data,
            context={"request": request},
        )
        serializer.is_valid(raise_exception=True)
        session = serializer.save()
        response_serializer = PaymentCheckoutSessionSerializer(session)
        return Response(response_serializer.data, status=status.HTTP_201_CREATED)


class PaymentCheckoutSessionDetailView(generics.RetrieveAPIView):
    permission_classes = (IsAuthenticated,)
    serializer_class = PaymentCheckoutSessionSerializer
    lookup_field = "uuid"
    lookup_url_kwarg = "session_uuid"

    def get_queryset(self):
        return PaymentCheckoutSession.objects.filter(user=self.request.user).select_related(
            "product",
            "price",
        )


class PaymentEntitlementListView(generics.ListAPIView):
    permission_classes = (IsAuthenticated,)
    serializer_class = PaymentEntitlementSerializer

    def get_queryset(self):
        return (
            PaymentEntitlement.objects.filter(user=self.request.user)
            .select_related("product", "checkout_session")
            .order_by("-created_at")
        )


class PaymentAccessSummaryView(APIView):
    permission_classes = (IsAuthenticated,)

    def get(self, request):
        serializer = PaymentAccessSummaryResponseSerializer(
            serialize_payment_access_summary(request.user)
        )
        return Response(serializer.data)
