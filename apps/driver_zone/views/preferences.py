from rest_framework import generics
from rest_framework.permissions import IsAuthenticated

from apps.driver_zone.selectors.preferences import get_or_create_driver_zone_preferences
from apps.driver_zone.serializers import DriverZoneUserPreferenceSerializer


class DriverZoneUserPreferenceView(generics.RetrieveUpdateAPIView):
    permission_classes = (IsAuthenticated,)
    serializer_class = DriverZoneUserPreferenceSerializer
    http_method_names = ("get", "patch", "head", "options")

    def get_object(self):
        return get_or_create_driver_zone_preferences(user=self.request.user)
