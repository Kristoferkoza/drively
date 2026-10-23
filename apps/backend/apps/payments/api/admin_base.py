from django.db import transaction
from rest_framework import generics, status
from rest_framework.response import Response

from apps.payments.admin_api import PaymentAdminListMixin, lock_for_write
from apps.payments.events import field_changes, record_operator_write
from apps.payments.permissions import IsPaymentAdmin


class ImmutableCodeUpdateMixin:
    def update(self, instance, validated_data):
        validated_data.pop("code", None)
        return super().update(instance, validated_data)


class OperatorAuditMixin:
    """Every operator write leaves an event with its author, its time and what moved."""

    audit_event_type: str

    def create(self, validated_data):
        with transaction.atomic():
            instance = super().create(validated_data)
            self._record_write(instance, before={}, fields=validated_data)
        return instance

    def update(self, instance, validated_data):
        before = {field: getattr(instance, field) for field in validated_data}
        with transaction.atomic():
            instance = super().update(instance, validated_data)
            self._record_write(instance, before=before, fields=validated_data)
        return instance

    def _record_write(self, instance, *, before, fields):
        record_operator_write(
            event_type=self.audit_event_type,
            subject=instance,
            actor=self.context["request"].user,
            changes={
                **field_changes(
                    before=before,
                    after={field: getattr(instance, field) for field in fields},
                ),
                **self.write_related(instance),
            },
        )

    def write_related(self, instance) -> dict:
        # Related rows a serializer writes in the same transaction, returned as audit changes.
        return {}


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
        # Locked from validation to save: the checks see the row the save overwrites, and a
        # concurrent change (a school resubmitting company data) is not written back over.
        with transaction.atomic():
            instance = self.get_object()
            instance = lock_for_write(instance)
            serializer = self.get_serializer(instance, data=request.data, partial=True)
            serializer.is_valid(raise_exception=True)
            instance = serializer.save()
        response_serializer = self.read_serializer_class(instance)
        return Response(response_serializer.data)
