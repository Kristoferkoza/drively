from drf_spectacular.utils import extend_schema, extend_schema_view
from rest_framework import generics, status
from rest_framework.response import Response
from rest_framework.views import APIView

from apps.common.feature_flags import MarketplaceOnlyMixin

from ..selectors.orders import get_user_checkout_sessions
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
class PaymentCheckoutSessionListCreateView(MarketplaceOnlyMixin, APIView):
    # What was already bought stays readable, only a new purchase needs the marketplace.
    marketplace_only_methods = ("POST",)

    def get_queryset(self):
        return get_user_checkout_sessions(self.request.user)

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
    serializer_class = PaymentCheckoutSessionSerializer
    lookup_field = "uuid"
    lookup_url_kwarg = "session_uuid"

    def get_queryset(self):
        return get_user_checkout_sessions(self.request.user)
