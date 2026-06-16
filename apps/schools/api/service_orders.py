from rest_framework import generics
from rest_framework.permissions import IsAuthenticated

from ..models import DrivingHourBalance
from ..serializers.service_orders import DrivingHourBalanceSerializer


class MyDrivingHourBalanceListView(generics.ListAPIView):
    permission_classes = (IsAuthenticated,)
    serializer_class = DrivingHourBalanceSerializer

    def get_queryset(self):
        return (
            DrivingHourBalance.objects.filter(user=self.request.user)
            .select_related("school", "service", "service_order", "category")
            .prefetch_related("service__categories")
            .order_by("school__name", "service__name", "-created_at")
        )
