from rest_framework import generics, status
from rest_framework.response import Response

from apps.payments.admin_api import PaymentAdminListMixin
from apps.payments.permissions import IsPaymentAdmin


class ImmutableCodeUpdateMixin:
    def update(self, instance, validated_data):
        validated_data.pop("code", None)
        return super().update(instance, validated_data)


class LowercaseCodeMixin:
    def validate_code(self, value: str) -> str:
        return value.strip().lower()


class PaymentAdminListCreateAPIView(PaymentAdminListMixin, generics.ListCreateAPIView):
    permission_classes = (IsPaymentAdmin,)

    def get_serializer_class(self):
        if self.request.method == "POST":
            return self.write_serializer_class
        return self.read_serializer_class

    def create(self, request, *args, **kwargs):
        serializer = self.get_serializer(data=request.data)
        serializer.is_valid(raise_exception=True)
        instance = serializer.save()
        response_serializer = self.read_serializer_class(instance)
        return Response(response_serializer.data, status=status.HTTP_201_CREATED)


class PaymentAdminRetrieveUpdateAPIView(generics.RetrieveUpdateAPIView):
    permission_classes = (IsPaymentAdmin,)
    http_method_names = ["get", "patch", "head", "options"]
    lookup_field = "uuid"

    def get_serializer_class(self):
        if self.request.method == "PATCH":
            return self.write_serializer_class
        return self.read_serializer_class

    def update(self, request, *args, **kwargs):
        instance = self.get_object()
        serializer = self.get_serializer(instance, data=request.data, partial=True)
        serializer.is_valid(raise_exception=True)
        instance = serializer.save()
        response_serializer = self.read_serializer_class(instance)
        return Response(response_serializer.data)
