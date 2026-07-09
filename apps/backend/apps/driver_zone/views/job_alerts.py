from rest_framework import generics
from rest_framework.permissions import IsAuthenticated
from rest_framework.response import Response

from apps.driver_zone.models import DriverZoneJobAlert
from apps.driver_zone.selectors.job_alerts import user_driver_zone_job_alerts
from apps.driver_zone.serializers import (
    DriverZoneJobAlertListSerializer,
    DriverZoneJobAlertSerializer,
)


class DriverZoneJobAlertListCreateView(generics.ListCreateAPIView):
    permission_classes = (IsAuthenticated,)
    serializer_class = DriverZoneJobAlertSerializer

    def get_queryset(self):
        return user_driver_zone_job_alerts(user=self.request.user)

    def list(self, request, *args, **kwargs):
        serializer = DriverZoneJobAlertListSerializer({"items": self.get_queryset()})
        return Response(serializer.data)


class DriverZoneJobAlertDetailView(generics.RetrieveUpdateDestroyAPIView):
    permission_classes = (IsAuthenticated,)
    serializer_class = DriverZoneJobAlertSerializer
    lookup_field = "uuid"
    lookup_url_kwarg = "alert_uuid"
    http_method_names = ("get", "patch", "delete", "head", "options")

    def get_queryset(self):
        return DriverZoneJobAlert.objects.filter(user=self.request.user)
