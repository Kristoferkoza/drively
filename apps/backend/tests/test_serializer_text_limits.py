"""A text field declared by hand loses the column limit ModelSerializer would copy: a 500, not a 400."""

import pytest
from django.core.exceptions import FieldDoesNotExist
from django.db import models
from drf_spectacular.generators import SchemaGenerator
from rest_framework import serializers

from apps.driver_zone.models import DriverZoneLegalUpdateSubscription
from apps.driver_zone.serializers.legal_update_subscriptions import (
    DriverZoneLegalUpdateSubscriptionSerializer,
)

# What these fields receive never reaches the column as sent.
NOT_STORED_AS_SENT = {
    # Hashed before it is saved.
    "apps.users.serializers.auth.RegisterSerializer.password",
    # An unknown source is stored as ORGANIC.
    "apps.schools.serializers.leads.SchoolLeadCreateSerializer.source",
}


@pytest.fixture(scope="module")
def input_serializers():
    """Every model serializer a request body is parsed with, per the published schema."""
    generator = SchemaGenerator()
    schema = generator.get_schema(request=None, public=True)
    components = schema["components"]["schemas"]
    pending = [
        operation["requestBody"]
        for methods in schema["paths"].values()
        for operation in methods.values()
        if isinstance(operation, dict) and "requestBody" in operation
    ]
    names = set()
    while pending:
        node = pending.pop()
        if isinstance(node, list):
            pending.extend(node)
        elif isinstance(node, dict):
            name = node.get("$ref", "").rsplit("/", 1)[-1]
            if name and name not in names:
                names.add(name)
                pending.append(components.get(name, {}))
            pending.extend(node.values())
    # The registry is the only map from a component back to its serializer.
    found = {
        component.object if isinstance(component.object, type) else type(component.object)
        for component in generator.registry._components.values()
        if component.name in names
    }
    return {
        serializer for serializer in found if issubclass(serializer, serializers.ModelSerializer)
    }


def _column(model, source):
    column = None
    for part in source.split("."):
        try:
            column = model._meta.get_field(part)
        except (AttributeError, FieldDoesNotExist):
            return None
        model = column.related_model
    return column


def _unlimited_text_fields(model_serializers):
    offenders = set()
    for serializer in model_serializers:
        model = getattr(getattr(serializer, "Meta", None), "model", None)
        if model is None:
            continue
        for name, field in serializer._declared_fields.items():
            if field.read_only or not isinstance(field, serializers.CharField):
                continue
            column = _column(model, field.source or name)
            if not isinstance(column, models.CharField) or column.max_length is None:
                continue
            if field.max_length is None or field.max_length > column.max_length:
                offenders.add(f"{serializer.__module__}.{serializer.__qualname__}.{name}")
    return offenders


def test_a_declared_text_field_is_not_longer_than_its_column(input_serializers):
    assert _unlimited_text_fields(input_serializers) - NOT_STORED_AS_SENT == set()


def test_the_check_reaches_the_serializers_that_parse_a_request_body(input_serializers):
    assert DriverZoneLegalUpdateSubscriptionSerializer in input_serializers
    assert _unlimited_text_fields(input_serializers) >= NOT_STORED_AS_SENT


def test_a_field_without_the_column_limit_or_with_a_larger_one_is_reported():
    class Subscription(serializers.ModelSerializer):
        licenseCategory = serializers.CharField(source="license_category")
        city = serializers.CharField(max_length=500)
        name = serializers.CharField(max_length=120)

        class Meta:
            model = DriverZoneLegalUpdateSubscription
            fields = ("licenseCategory", "city", "name")

    found = {offender.rsplit(".", 1)[1] for offender in _unlimited_text_fields([Subscription])}

    assert found == {"licenseCategory", "city"}
