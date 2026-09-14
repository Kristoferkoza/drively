from django.shortcuts import get_object_or_404
from drf_spectacular.utils import extend_schema
from rest_framework import generics, status
from rest_framework.response import Response
from rest_framework.views import APIView

from ..admin_api import (
    PaymentAdminListMixin,
    filter_queryset_by_param,
    paginated_list_response,
)
from ..permissions import IsPaymentAdmin
from ..selectors.access import get_all_entitlements, get_all_subscriptions
from ..selectors.orders import (
    get_all_checkout_sessions,
    get_all_orders,
    get_all_provider_events,
    get_all_refunds,
    get_all_transactions,
)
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
from ..serializers.queries import (
    CheckoutSessionListQuerySerializer,
    EntitlementListQuerySerializer,
    OrderListQuerySerializer,
    ProviderEventListQuerySerializer,
    RefundListQuerySerializer,
    SubscriptionListQuerySerializer,
    TransactionListQuerySerializer,
)


@extend_schema(responses=paginated_list_response(PaymentCheckoutSessionSerializer))
class PaymentAdminCheckoutSessionListView(PaymentAdminListMixin, generics.ListAPIView):
    permission_classes = (IsPaymentAdmin,)
    serializer_class = PaymentCheckoutSessionSerializer

    query_serializer_class = CheckoutSessionListQuerySerializer

    def get_queryset(self):
        queryset = get_all_checkout_sessions().order_by("-created_at")
        queryset = filter_queryset_by_param(queryset, self.query, param="status", field="status")
        queryset = filter_queryset_by_param(
            queryset,
            self.query,
            param="productCode",
            field="product__code",
        )
        queryset = filter_queryset_by_param(
            queryset,
            self.query,
            param="sourceType",
            field="source_type",
        )
        user_email = self.query.get("userEmail")
        if user_email:
            queryset = queryset.filter(user__email__icontains=user_email)
        return queryset


@extend_schema(responses=paginated_list_response(PaymentAdminOrderSerializer))
class PaymentAdminOrderListView(PaymentAdminListMixin, generics.ListAPIView):
    permission_classes = (IsPaymentAdmin,)
    serializer_class = PaymentAdminOrderSerializer

    query_serializer_class = OrderListQuerySerializer

    def get_queryset(self):
        queryset = get_all_orders().order_by("-created_at")
        queryset = filter_queryset_by_param(queryset, self.query, param="status", field="status")
        queryset = filter_queryset_by_param(
            queryset,
            self.query,
            param="sourceType",
            field="source_type",
        )
        user_email = self.query.get("userEmail")
        if user_email:
            queryset = queryset.filter(user__email__icontains=user_email)
        return queryset


@extend_schema(responses=paginated_list_response(PaymentAdminTransactionSerializer))
class PaymentAdminTransactionListView(PaymentAdminListMixin, generics.ListAPIView):
    permission_classes = (IsPaymentAdmin,)
    serializer_class = PaymentAdminTransactionSerializer

    query_serializer_class = TransactionListQuerySerializer

    def get_queryset(self):
        queryset = get_all_transactions().order_by("-created_at")
        queryset = filter_queryset_by_param(queryset, self.query, param="status", field="status")
        queryset = filter_queryset_by_param(
            queryset,
            self.query,
            param="provider",
            field="provider",
        )
        user_email = self.query.get("userEmail")
        if user_email:
            queryset = queryset.filter(checkout_session__user__email__icontains=user_email)
        return queryset


@extend_schema(responses=paginated_list_response(PaymentSubscriptionSerializer))
class PaymentAdminSubscriptionListView(PaymentAdminListMixin, generics.ListAPIView):
    permission_classes = (IsPaymentAdmin,)
    serializer_class = PaymentSubscriptionSerializer

    query_serializer_class = SubscriptionListQuerySerializer

    def get_queryset(self):
        queryset = get_all_subscriptions().order_by("-created_at")
        queryset = filter_queryset_by_param(queryset, self.query, param="status", field="status")
        queryset = filter_queryset_by_param(
            queryset,
            self.query,
            param="productCode",
            field="product__code",
        )
        user_email = self.query.get("userEmail")
        if user_email:
            queryset = queryset.filter(user__email__icontains=user_email)
        return queryset


@extend_schema(responses=paginated_list_response(PaymentEntitlementSerializer))
class PaymentAdminEntitlementListView(PaymentAdminListMixin, generics.ListAPIView):
    permission_classes = (IsPaymentAdmin,)
    serializer_class = PaymentEntitlementSerializer

    query_serializer_class = EntitlementListQuerySerializer

    def get_queryset(self):
        queryset = get_all_entitlements().order_by("-created_at")
        queryset = filter_queryset_by_param(queryset, self.query, param="status", field="status")
        queryset = filter_queryset_by_param(queryset, self.query, param="code", field="code")
        user_email = self.query.get("userEmail")
        if user_email:
            queryset = queryset.filter(user__email__icontains=user_email)
        return queryset


@extend_schema(responses=paginated_list_response(PaymentRefundSerializer))
class PaymentAdminRefundListView(PaymentAdminListMixin, generics.ListAPIView):
    permission_classes = (IsPaymentAdmin,)
    serializer_class = PaymentRefundSerializer

    query_serializer_class = RefundListQuerySerializer

    def get_queryset(self):
        queryset = get_all_refunds().order_by("-created_at")
        queryset = filter_queryset_by_param(queryset, self.query, param="status", field="status")
        return filter_queryset_by_param(
            queryset,
            self.query,
            param="provider",
            field="provider",
        )


@extend_schema(responses=paginated_list_response(PaymentProviderEventSerializer))
class PaymentAdminProviderEventListView(PaymentAdminListMixin, generics.ListAPIView):
    permission_classes = (IsPaymentAdmin,)
    serializer_class = PaymentProviderEventSerializer

    query_serializer_class = ProviderEventListQuerySerializer

    def get_queryset(self):
        queryset = get_all_provider_events().order_by("-created_at")
        queryset = filter_queryset_by_param(queryset, self.query, param="status", field="status")
        queryset = filter_queryset_by_param(
            queryset,
            self.query,
            param="eventType",
            field="event_type",
        )
        return filter_queryset_by_param(
            queryset,
            self.query,
            param="provider",
            field="provider",
        )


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
        checkout_session = serializer.save()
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
        refund = serializer.save()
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
        refund = serializer.save()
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
        get_all_checkout_sessions(),
        uuid=session_uuid,
    )


def get_admin_refund_or_404(refund_uuid):
    return get_object_or_404(get_all_refunds(), uuid=refund_uuid)
