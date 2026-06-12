from rest_framework import generics
from rest_framework.permissions import IsAuthenticated
from rest_framework.response import Response

from apps.driver_zone.models import DriverZoneLegalUpdateSubscription
from apps.driver_zone.selectors.legal_update_subscriptions import (
    user_driver_zone_legal_update_subscriptions,
)
from apps.driver_zone.serializers import (
    DriverZoneLegalUpdateSubscriptionListSerializer,
    DriverZoneLegalUpdateSubscriptionSerializer,
)


class DriverZoneLegalUpdateSubscriptionListCreateView(generics.ListCreateAPIView):
    permission_classes = (IsAuthenticated,)
    serializer_class = DriverZoneLegalUpdateSubscriptionSerializer

    def get_queryset(self):
        return user_driver_zone_legal_update_subscriptions(user=self.request.user)

    def list(self, request, *args, **kwargs):
        serializer = DriverZoneLegalUpdateSubscriptionListSerializer(
            {"items": self.get_queryset()}
        )
        return Response(serializer.data)


class DriverZoneLegalUpdateSubscriptionDetailView(
    generics.RetrieveUpdateDestroyAPIView,
):
    permission_classes = (IsAuthenticated,)
    serializer_class = DriverZoneLegalUpdateSubscriptionSerializer
    lookup_field = "uuid"
    lookup_url_kwarg = "subscription_uuid"
    http_method_names = ("get", "patch", "delete", "head", "options")

    def get_queryset(self):
        return DriverZoneLegalUpdateSubscription.objects.filter(user=self.request.user)
