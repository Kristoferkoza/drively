from django.shortcuts import get_object_or_404
from drf_spectacular.utils import extend_schema
from rest_framework import generics, status
from rest_framework.response import Response
from rest_framework.views import APIView

from ..admin_api import filter_queryset_by_param, get_payment_admin_list_limit
from ..exceptions import PaymentCheckoutError
from ..models import (
    PaymentCheckoutSession,
    PaymentEntitlement,
    PaymentOrder,
    PaymentProviderEvent,
    PaymentRefund,
    PaymentSubscription,
    PaymentTransaction,
)
from ..permissions import IsPaymentAdmin
from ..serializers import (
    PaymentAdminCheckoutResolveSerializer,
    PaymentAdminOrderSerializer,
    PaymentAdminRefundCreateSerializer,
    PaymentAdminRefundResolveSerializer,
    PaymentAdminTransactionSerializer,
    PaymentCheckoutSessionSerializer,
    PaymentEntitlementSerializer,
    PaymentOperationsSummarySerializer,
    PaymentProviderEventSerializer,
    PaymentRefundSerializer,
    PaymentSubscriptionSerializer,
    serialize_payment_operations_summary,
)


class PaymentAdminCheckoutSessionListView(generics.ListAPIView):
    permission_classes = (IsPaymentAdmin,)
    serializer_class = PaymentCheckoutSessionSerializer

    def get_queryset(self):
        queryset = get_admin_checkout_session_queryset().order_by("-created_at")
        queryset = filter_queryset_by_param(queryset, self.request, param="status", field="status")
        queryset = filter_queryset_by_param(
            queryset,
            self.request,
            param="productCode",
            field="product__code",
        )
        queryset = filter_queryset_by_param(
            queryset,
            self.request,
            param="sourceType",
            field="source_type",
        )
        user_email = self.request.query_params.get("userEmail")
        if user_email:
            queryset = queryset.filter(user__email__icontains=user_email)
        return queryset[: get_payment_admin_list_limit(self.request)]


class PaymentAdminOrderListView(generics.ListAPIView):
    permission_classes = (IsPaymentAdmin,)
    serializer_class = PaymentAdminOrderSerializer

    def get_queryset(self):
        queryset = (
            PaymentOrder.objects.select_related("user", "checkout_session")
            .prefetch_related("lines")
            .order_by("-created_at")
        )
        queryset = filter_queryset_by_param(queryset, self.request, param="status", field="status")
        queryset = filter_queryset_by_param(
            queryset,
            self.request,
            param="sourceType",
            field="source_type",
        )
        user_email = self.request.query_params.get("userEmail")
        if user_email:
            queryset = queryset.filter(user__email__icontains=user_email)
        return queryset[: get_payment_admin_list_limit(self.request)]


class PaymentAdminTransactionListView(generics.ListAPIView):
    permission_classes = (IsPaymentAdmin,)
    serializer_class = PaymentAdminTransactionSerializer

    def get_queryset(self):
        queryset = PaymentTransaction.objects.select_related(
            "checkout_session",
            "checkout_session__user",
            "checkout_session__product",
        ).order_by("-created_at")
        queryset = filter_queryset_by_param(queryset, self.request, param="status", field="status")
        queryset = filter_queryset_by_param(
            queryset,
            self.request,
            param="provider",
            field="provider",
        )
        user_email = self.request.query_params.get("userEmail")
        if user_email:
            queryset = queryset.filter(checkout_session__user__email__icontains=user_email)
        return queryset[: get_payment_admin_list_limit(self.request)]


class PaymentAdminSubscriptionListView(generics.ListAPIView):
    permission_classes = (IsPaymentAdmin,)
    serializer_class = PaymentSubscriptionSerializer

    def get_queryset(self):
        queryset = PaymentSubscription.objects.select_related(
            "user",
            "product",
            "price",
            "checkout_session",
        ).order_by("-created_at")
        queryset = filter_queryset_by_param(queryset, self.request, param="status", field="status")
        queryset = filter_queryset_by_param(
            queryset,
            self.request,
            param="productCode",
            field="product__code",
        )
        user_email = self.request.query_params.get("userEmail")
        if user_email:
            queryset = queryset.filter(user__email__icontains=user_email)
        return queryset[: get_payment_admin_list_limit(self.request)]


class PaymentAdminEntitlementListView(generics.ListAPIView):
    permission_classes = (IsPaymentAdmin,)
    serializer_class = PaymentEntitlementSerializer

    def get_queryset(self):
        queryset = PaymentEntitlement.objects.select_related(
            "user",
            "product",
            "checkout_session",
            "granted_by",
        ).order_by("-created_at")
        queryset = filter_queryset_by_param(queryset, self.request, param="status", field="status")
        queryset = filter_queryset_by_param(queryset, self.request, param="code", field="code")
        user_email = self.request.query_params.get("userEmail")
        if user_email:
            queryset = queryset.filter(user__email__icontains=user_email)
        return queryset[: get_payment_admin_list_limit(self.request)]


class PaymentAdminRefundListView(generics.ListAPIView):
    permission_classes = (IsPaymentAdmin,)
    serializer_class = PaymentRefundSerializer

    def get_queryset(self):
        queryset = PaymentRefund.objects.select_related(
            "checkout_session",
            "order",
            "transaction",
        ).order_by("-created_at")
        queryset = filter_queryset_by_param(queryset, self.request, param="status", field="status")
        queryset = filter_queryset_by_param(
            queryset,
            self.request,
            param="provider",
            field="provider",
        )
        return queryset[: get_payment_admin_list_limit(self.request)]


class PaymentAdminProviderEventListView(generics.ListAPIView):
    permission_classes = (IsPaymentAdmin,)
    serializer_class = PaymentProviderEventSerializer

    def get_queryset(self):
        queryset = PaymentProviderEvent.objects.select_related(
            "checkout_session",
            "checkout_session__user",
            "transaction",
            "refund",
        ).order_by("-created_at")
        queryset = filter_queryset_by_param(queryset, self.request, param="status", field="status")
        queryset = filter_queryset_by_param(
            queryset,
            self.request,
            param="eventType",
            field="event_type",
        )
        queryset = filter_queryset_by_param(
            queryset,
            self.request,
            param="provider",
            field="provider",
        )
        return queryset[: get_payment_admin_list_limit(self.request)]


@extend_schema(
    request=PaymentAdminCheckoutResolveSerializer,
    responses=PaymentCheckoutSessionSerializer,
)
class PaymentAdminCheckoutResolveView(APIView):
    permission_classes = (IsPaymentAdmin,)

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


@extend_schema(
    request=PaymentAdminRefundCreateSerializer,
    responses={201: PaymentRefundSerializer},
)
class PaymentAdminCheckoutRefundCreateView(APIView):
    permission_classes = (IsPaymentAdmin,)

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


@extend_schema(
    request=PaymentAdminRefundResolveSerializer,
    responses=PaymentRefundSerializer,
)
class PaymentAdminRefundResolveView(APIView):
    permission_classes = (IsPaymentAdmin,)

    def post(self, request, refund_uuid):
        refund = get_admin_refund_or_404(refund_uuid)
        serializer = PaymentAdminRefundResolveSerializer(
            data=request.data,
            context={"request": request, "refund": refund},
        )
        serializer.is_valid(raise_exception=True)
        try:
            refund = serializer.save()
        except PaymentCheckoutError as exc:
            return Response({"detail": str(exc)}, status=status.HTTP_400_BAD_REQUEST)
        response_serializer = PaymentRefundSerializer(refund)
        return Response(response_serializer.data)


@extend_schema(responses=PaymentOperationsSummarySerializer)
class PaymentOperationsSummaryView(APIView):
    permission_classes = (IsPaymentAdmin,)

    def get(self, request):
        serializer = PaymentOperationsSummarySerializer(serialize_payment_operations_summary())
        return Response(serializer.data)


def get_admin_checkout_session_or_404(session_uuid):
    return get_object_or_404(
        get_admin_checkout_session_queryset(),
        uuid=session_uuid,
    )


def get_admin_refund_or_404(refund_uuid):
    return get_object_or_404(
        PaymentRefund.objects.select_related("checkout_session", "order", "transaction"),
        uuid=refund_uuid,
    )


def get_admin_checkout_session_queryset():
    return PaymentCheckoutSession.objects.select_related(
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
        "billing_documents__order",
        "promotion_redemptions__promotion_code",
        "promotion_redemptions__bonus_entitlement",
        "complaints",
    )
