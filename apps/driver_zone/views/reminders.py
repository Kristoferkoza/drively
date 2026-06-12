from rest_framework import generics
from rest_framework.permissions import IsAuthenticated
from rest_framework.response import Response

from apps.driver_zone.models import DriverZoneReminder
from apps.driver_zone.selectors.reminders import user_driver_zone_reminders
from apps.driver_zone.serializers import (
    DriverZoneReminderListSerializer,
    DriverZoneReminderSerializer,
)


class DriverZoneReminderListCreateView(generics.ListCreateAPIView):
    permission_classes = (IsAuthenticated,)
    serializer_class = DriverZoneReminderSerializer

    def get_queryset(self):
        return user_driver_zone_reminders(user=self.request.user)

    def list(self, request, *args, **kwargs):
        serializer = DriverZoneReminderListSerializer({"items": self.get_queryset()})
        return Response(serializer.data)


class DriverZoneReminderDetailView(generics.RetrieveUpdateDestroyAPIView):
    permission_classes = (IsAuthenticated,)
    serializer_class = DriverZoneReminderSerializer
    lookup_field = "uuid"
    lookup_url_kwarg = "reminder_uuid"
    http_method_names = ("get", "patch", "delete", "head", "options")

    def get_queryset(self):
        return DriverZoneReminder.objects.filter(user=self.request.user)
