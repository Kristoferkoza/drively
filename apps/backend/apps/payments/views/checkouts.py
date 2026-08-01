from drf_spectacular.utils import extend_schema, extend_schema_view
from rest_framework import generics, status
from rest_framework.permissions import IsAuthenticated
from rest_framework.response import Response
from rest_framework.views import APIView

from ..models import PaymentCheckoutSession
from ..serializers import (
    PaymentCheckoutSessionCreateSerializer,
    PaymentCheckoutSessionSerializer,
)


@extend_schema_view(
    get=extend_schema(responses=PaymentCheckoutSessionSerializer(many=True)),
    post=extend_schema(
        request=PaymentCheckoutSessionCreateSerializer,
        responses={201: PaymentCheckoutSessionSerializer},
    ),
)
class PaymentCheckoutSessionListCreateView(APIView):
    permission_classes = (IsAuthenticated,)

    def get_queryset(self):
        return get_user_checkout_session_queryset(self.request.user)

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


class PaymentCheckoutSessionDetailView(generics.RetrieveAPIView):
    permission_classes = (IsAuthenticated,)
    serializer_class = PaymentCheckoutSessionSerializer
    lookup_field = "uuid"
    lookup_url_kwarg = "session_uuid"

    def get_queryset(self):
        return get_user_checkout_session_queryset(self.request.user)


def get_user_checkout_session_queryset(user):
    return (
        PaymentCheckoutSession.objects.filter(user=user)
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
            "billing_documents__order",
            "promotion_redemptions__promotion_code",
            "promotion_redemptions__bonus_entitlement",
            "complaints",
        )
    )
