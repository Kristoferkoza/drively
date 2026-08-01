from drf_spectacular.utils import extend_schema
from rest_framework import generics
from rest_framework.permissions import IsAuthenticated
from rest_framework.response import Response
from rest_framework.views import APIView

from ..models import PaymentSubscription
from ..serializers import PaymentSubscriptionCancelSerializer, PaymentSubscriptionSerializer


class PaymentSubscriptionListView(generics.ListAPIView):
    permission_classes = (IsAuthenticated,)
    serializer_class = PaymentSubscriptionSerializer

    def get_queryset(self):
        return PaymentSubscription.objects.filter(user=self.request.user).select_related(
            "product",
            "price",
            "checkout_session",
        )


@extend_schema(
    request=PaymentSubscriptionCancelSerializer,
    responses=PaymentSubscriptionSerializer,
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
