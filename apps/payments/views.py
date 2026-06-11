from django.shortcuts import get_object_or_404
from rest_framework import generics, status
from rest_framework.permissions import AllowAny, IsAdminUser, IsAuthenticated
from rest_framework.response import Response
from rest_framework.views import APIView

from .models import (
    PaymentCheckoutSession,
    PaymentComplaint,
    PaymentEntitlement,
    PaymentProduct,
    PaymentPromotionRedemption,
    PaymentSubscription,
)
from .serializers import (
    PaymentAccessSummaryResponseSerializer,
    PaymentAdminCheckoutResolveSerializer,
    PaymentAdminRefundCreateSerializer,
    PaymentCheckoutSessionCreateSerializer,
    PaymentCheckoutSessionSerializer,
    PaymentComplaintCreateSerializer,
    PaymentComplaintSerializer,
    PaymentComplaintStatusUpdateSerializer,
    PaymentOperationsSummarySerializer,
    PaymentDemoWebhookSerializer,
    PaymentEntitlementSerializer,
    PaymentProductSerializer,
    PaymentPromotionCodePreviewResponseSerializer,
    PaymentPromotionCodePreviewSerializer,
    PaymentPromotionCodeRedeemSerializer,
    PaymentPromotionRedemptionSerializer,
    PaymentProviderEventSerializer,
    PaymentRefundSerializer,
    PaymentSubscriptionCancelSerializer,
    PaymentSubscriptionSerializer,
    serialize_payment_access_summary,
    serialize_payment_operations_summary,
)
from .services import (
    PaymentCheckoutError,
    cancel_payment_complaint_for_user,
    verify_demo_webhook_signature,
)


class PaymentDemoWebhookView(APIView):
    permission_classes = (AllowAny,)

    def post(self, request):
        signature = request.META.get("HTTP_X_DRIVELY_DEMO_SIGNATURE", "")
        if not verify_demo_webhook_signature(signature):
            return Response(
                {"detail": "Nieprawidłowy podpis zdarzenia operatora."},
                status=status.HTTP_403_FORBIDDEN,
            )

        serializer = PaymentDemoWebhookSerializer(data=request.data)
        serializer.is_valid(raise_exception=True)
        event = serializer.save()
        response_serializer = PaymentProviderEventSerializer(event)
        return Response(response_serializer.data)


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
                "provider_fee_policy",
                "promotion_code",
                "order",
            )
            .prefetch_related(
                "transactions",
                "order__lines",
                "refunds",
                "consents",
                "promotion_redemptions__promotion_code",
                "promotion_redemptions__bonus_entitlement",
                "complaints",
            )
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
                "provider_fee_policy",
                "promotion_code",
                "order",
            )
            .prefetch_related(
                "transactions",
                "order__lines",
                "refunds",
                "consents",
                "promotion_redemptions__promotion_code",
                "promotion_redemptions__bonus_entitlement",
                "complaints",
            )
        )


class PaymentComplaintListCreateView(APIView):
    permission_classes = (IsAuthenticated,)

    def get_checkout_session(self, request, session_uuid):
        return get_object_or_404(
            PaymentCheckoutSession.objects.filter(user=request.user),
            uuid=session_uuid,
        )

    def get(self, request, session_uuid):
        checkout_session = self.get_checkout_session(request, session_uuid)
        complaints = PaymentComplaint.objects.filter(
            checkout_session=checkout_session,
            user=request.user,
        )
        serializer = PaymentComplaintSerializer(complaints, many=True)
        return Response(serializer.data)

    def post(self, request, session_uuid):
        checkout_session = self.get_checkout_session(request, session_uuid)
        serializer = PaymentComplaintCreateSerializer(
            data=request.data,
            context={
                "request": request,
                "checkout_session": checkout_session,
            },
        )
        serializer.is_valid(raise_exception=True)
        complaint = serializer.save()
        response_serializer = PaymentComplaintSerializer(complaint)
        return Response(response_serializer.data, status=status.HTTP_201_CREATED)


class PaymentComplaintCancelView(APIView):
    permission_classes = (IsAuthenticated,)

    def post(self, request, session_uuid, complaint_uuid):
        checkout_session = get_object_or_404(
            PaymentCheckoutSession.objects.filter(user=request.user),
            uuid=session_uuid,
        )
        complaint = get_object_or_404(
            PaymentComplaint.objects.filter(
                user=request.user,
                checkout_session=checkout_session,
            ),
            uuid=complaint_uuid,
        )
        try:
            complaint = cancel_payment_complaint_for_user(
                complaint=complaint,
                user=request.user,
            )
        except PaymentCheckoutError as exc:
            return Response({"detail": str(exc)}, status=status.HTTP_400_BAD_REQUEST)

        response_serializer = PaymentComplaintSerializer(complaint)
        return Response(response_serializer.data)


def get_admin_checkout_session_or_404(session_uuid):
    return get_object_or_404(
        PaymentCheckoutSession.objects.select_related(
            "product",
            "price",
            "seller_account",
            "commission_policy",
            "provider_fee_policy",
            "promotion_code",
            "order",
        ).prefetch_related(
            "transactions",
            "order__lines",
            "refunds",
            "consents",
            "promotion_redemptions__promotion_code",
            "promotion_redemptions__bonus_entitlement",
            "complaints",
        ),
        uuid=session_uuid,
    )


class PaymentAdminCheckoutResolveView(APIView):
    permission_classes = (IsAdminUser,)

    def post(self, request, session_uuid):
        checkout_session = get_admin_checkout_session_or_404(session_uuid)
        serializer = PaymentAdminCheckoutResolveSerializer(
            data=request.data,
            context={"request": request, "checkout_session": checkout_session},
        )
        serializer.is_valid(raise_exception=True)
        try:
            checkout_session = serializer.save()
        except PaymentCheckoutError as exc:
            return Response({"detail": str(exc)}, status=status.HTTP_400_BAD_REQUEST)
        response_serializer = PaymentCheckoutSessionSerializer(checkout_session)
        return Response(response_serializer.data)


class PaymentAdminCheckoutRefundCreateView(APIView):
    permission_classes = (IsAdminUser,)

    def post(self, request, session_uuid):
        checkout_session = get_admin_checkout_session_or_404(session_uuid)
        serializer = PaymentAdminRefundCreateSerializer(
            data=request.data,
            context={"request": request, "checkout_session": checkout_session},
        )
        serializer.is_valid(raise_exception=True)
        try:
            refund = serializer.save()
        except PaymentCheckoutError as exc:
            return Response({"detail": str(exc)}, status=status.HTTP_400_BAD_REQUEST)
        response_serializer = PaymentRefundSerializer(refund)
        return Response(response_serializer.data, status=status.HTTP_201_CREATED)


class PaymentComplaintAdminListView(generics.ListAPIView):
    permission_classes = (IsAdminUser,)
    serializer_class = PaymentComplaintSerializer

    def get_queryset(self):
        queryset = (
            PaymentComplaint.objects.select_related(
                "user",
                "checkout_session",
                "refund",
                "handled_by",
            )
            .order_by("-created_at")
        )
        status_filter = self.request.query_params.get("status")
        if status_filter:
            queryset = queryset.filter(status=status_filter)
        return queryset


class PaymentComplaintAdminStatusUpdateView(APIView):
    permission_classes = (IsAdminUser,)

    def post(self, request, complaint_uuid):
        complaint = get_object_or_404(
            PaymentComplaint.objects.select_related(
                "user",
                "checkout_session",
                "refund",
                "handled_by",
            ),
            uuid=complaint_uuid,
        )
        serializer = PaymentComplaintStatusUpdateSerializer(
            data=request.data,
            context={"request": request, "complaint": complaint},
        )
        serializer.is_valid(raise_exception=True)
        complaint = serializer.save()
        response_serializer = PaymentComplaintSerializer(complaint)
        return Response(response_serializer.data)


class PaymentOperationsSummaryView(APIView):
    permission_classes = (IsAdminUser,)

    def get(self, request):
        serializer = PaymentOperationsSummarySerializer(
            serialize_payment_operations_summary()
        )
        return Response(serializer.data)


class PaymentEntitlementListView(generics.ListAPIView):
    permission_classes = (IsAuthenticated,)
    serializer_class = PaymentEntitlementSerializer

    def get_queryset(self):
        return (
            PaymentEntitlement.objects.filter(user=self.request.user)
            .select_related("product", "checkout_session", "granted_by")
            .order_by("-created_at")
        )


class PaymentAccessSummaryView(APIView):
    permission_classes = (IsAuthenticated,)

    def get(self, request):
        serializer = PaymentAccessSummaryResponseSerializer(
            serialize_payment_access_summary(request.user)
        )
        return Response(serializer.data)
