from drf_spectacular.utils import extend_schema
from rest_framework import generics
from rest_framework.response import Response
from rest_framework.views import APIView

from ..selectors.access import get_user_subscriptions
from ..serializers import PaymentSubscriptionCancelSerializer, PaymentSubscriptionSerializer


class PaymentSubscriptionListView(generics.ListAPIView):
    serializer_class = PaymentSubscriptionSerializer

    def get_queryset(self):
        return get_user_subscriptions(self.request.user)


@extend_schema(
    request=PaymentSubscriptionCancelSerializer,
    responses=PaymentSubscriptionSerializer,
)
class PaymentSubscriptionCancelView(APIView):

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
