from rest_framework import generics, status
from rest_framework.permissions import IsAuthenticated
from rest_framework.response import Response
from rest_framework.views import APIView

from .models import (
    PaymentCheckoutSession,
    PaymentEntitlement,
    PaymentProduct,
    PaymentSubscription,
)
from .serializers import (
    PaymentAccessSummaryResponseSerializer,
    PaymentCheckoutSessionCreateSerializer,
    PaymentCheckoutSessionSerializer,
    PaymentEntitlementSerializer,
    PaymentProductSerializer,
    PaymentSubscriptionCancelSerializer,
    PaymentSubscriptionSerializer,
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


class PaymentCheckoutSessionListCreateView(APIView):
    permission_classes = (IsAuthenticated,)

    def get_queryset(self):
        return (
            PaymentCheckoutSession.objects.filter(user=self.request.user)
            .select_related(
                "product",
                "price",
                "seller_account",
                "commission_policy",
                "order",
            )
            .prefetch_related("transactions", "order__lines", "refunds", "consents")
        )

    def get(self, request):
        serializer = PaymentCheckoutSessionSerializer(self.get_queryset(), many=True)
        return Response(serializer.data)

    def post(self, request):
        serializer = PaymentCheckoutSessionCreateSerializer(
            data=request.data,
            context={"request": request},
        )
        serializer.is_valid(raise_exception=True)
        session = serializer.save()
        response_serializer = PaymentCheckoutSessionSerializer(session)
        return Response(response_serializer.data, status=status.HTTP_201_CREATED)


class PaymentSubscriptionListView(generics.ListAPIView):
    permission_classes = (IsAuthenticated,)
    serializer_class = PaymentSubscriptionSerializer

    def get_queryset(self):
        return PaymentSubscription.objects.filter(user=self.request.user).select_related(
            "product",
            "price",
            "checkout_session",
        )


class PaymentSubscriptionCancelView(APIView):
    permission_classes = (IsAuthenticated,)

    def post(self, request, subscription_uuid):
        serializer = PaymentSubscriptionCancelSerializer(
            data=request.data,
            context={
                "request": request,
                "subscription_uuid": subscription_uuid,
            },
        )
        serializer.is_valid(raise_exception=True)
        subscription = serializer.save()
        response_serializer = PaymentSubscriptionSerializer(subscription)
        return Response(response_serializer.data)


class PaymentCheckoutSessionDetailView(generics.RetrieveAPIView):
    permission_classes = (IsAuthenticated,)
    serializer_class = PaymentCheckoutSessionSerializer
    lookup_field = "uuid"
    lookup_url_kwarg = "session_uuid"

    def get_queryset(self):
        return (
            PaymentCheckoutSession.objects.filter(user=self.request.user)
            .select_related(
                "product",
                "price",
                "seller_account",
                "commission_policy",
                "order",
            )
            .prefetch_related("transactions", "order__lines", "refunds", "consents")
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
