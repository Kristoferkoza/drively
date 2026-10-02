"""A text field declared by hand loses the column limit ModelSerializer would copy: a 500, not a 400."""

import re

import pytest
from django.contrib.auth import get_user_model
from django.core.exceptions import FieldDoesNotExist
from django.db import models
from drf_spectacular.generators import SchemaGenerator
from rest_framework import serializers

from apps.common.api.support import SupportReportCreateSerializer
from apps.common.models import SupportReport
from apps.driver_zone.models import DriverZoneLegalUpdateSubscription
from apps.driver_zone.serializers.legal_update_subscriptions import (
    DriverZoneLegalUpdateSubscriptionSerializer,
)
from apps.payments.models import PaymentComplaint
from apps.payments.serializers.complaints import PaymentComplaintCreateSerializer
from apps.schools.models.lesson_documentation import LessonTeachingNote
from apps.schools.models.message_templates import SchoolMessageTemplate
from apps.schools.models.schools import DrivingSchool
from apps.schools.models.student_leads import StudentLead
from apps.schools.serializers.lesson_documentation import LessonTeachingNoteUpdateSerializer
from apps.schools.serializers.message_templates import SchoolMessageTemplateUpsertSerializer
from apps.schools.serializers.settings import SchoolSettingsDataWriteSerializer
from apps.schools.serializers.student_leads import StudentLeadCreateSerializer
from apps.schools.serializers.students import SchoolStudentEnrollmentCreateSerializer
from apps.theory.models.exam_sessions import ExamSession
from apps.theory.serializers import CreateExamSessionSerializer
from apps.users.serializers.social_auth import SocialAuthOnboardingCompleteSerializer

User = get_user_model()

# A plain serializer names no model, so the one its service writes the fields to is named here.
WRITTEN_TO = {
    SupportReportCreateSerializer: SupportReport,
    PaymentComplaintCreateSerializer: PaymentComplaint,
    StudentLeadCreateSerializer: StudentLead,
    SchoolStudentEnrollmentCreateSerializer: User,
    SocialAuthOnboardingCompleteSerializer: User,
    SchoolSettingsDataWriteSerializer: DrivingSchool,
    SchoolMessageTemplateUpsertSerializer: SchoolMessageTemplate,
    LessonTeachingNoteUpdateSerializer: LessonTeachingNote,
    CreateExamSessionSerializer: ExamSession,
}

# What these fields receive never reaches the column as sent.
NOT_STORED_AS_SENT = {
    # Hashed before it is saved.
    "apps.users.serializers.auth.RegisterSerializer.password",
    # An unknown source is stored as ORGANIC.
    "apps.schools.serializers.leads.SchoolLeadCreateSerializer.source",
    # Refused unless it names a template kind.
    "apps.schools.serializers.message_templates.SchoolMessageTemplateUpsertSerializer.kind",
    # Refused unless it names a visibility.
    "apps.schools.serializers.lesson_documentation.LessonTeachingNoteUpdateSerializer.visibility",
    # An unsupported language is stored as none.
    "apps.theory.serializers.CreateExamSessionSerializer.language",
}


@pytest.fixture(scope="module")
def input_serializers():
    """Every serializer a request body is parsed with, per the published schema."""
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
    return {
        component.object if isinstance(component.object, type) else type(component.object)
        for component in generator.registry._components.values()
        if component.name in names
    }


def _written_models(input_serializers):
    model_serializers = {
        serializer: serializer.Meta.model
        for serializer in input_serializers
        if issubclass(serializer, serializers.ModelSerializer)
        and getattr(getattr(serializer, "Meta", None), "model", None) is not None
    }
    return {**model_serializers, **WRITTEN_TO}


def _column(model, source):
    column = None
    for part in source.split("."):
        try:
            column = model._meta.get_field(part)
        except (AttributeError, FieldDoesNotExist):
            return None
        model = column.related_model
    return column


def _snake_case(name):
    return re.sub(r"(?<!^)(?=[A-Z])", "_", name).lower()


def _unlimited_text_fields(written_models):
    offenders = set()
    for serializer, model in written_models.items():
        for name, field in serializer._declared_fields.items():
            if field.read_only or not isinstance(field, serializers.CharField):
                continue
            column = _column(model, field.source or name) or _column(model, _snake_case(name))
            if not isinstance(column, models.CharField) or column.max_length is None:
                continue
            if field.max_length is None or field.max_length > column.max_length:
                offenders.add(f"{serializer.__module__}.{serializer.__qualname__}.{name}")
    return offenders


def test_a_declared_text_field_is_not_longer_than_its_column(input_serializers):
    offenders = _unlimited_text_fields(_written_models(input_serializers))

    assert offenders - NOT_STORED_AS_SENT == set()


def test_the_check_reaches_the_serializers_that_parse_a_request_body(input_serializers):
    assert DriverZoneLegalUpdateSubscriptionSerializer in input_serializers
    assert set(WRITTEN_TO) <= input_serializers
    assert _unlimited_text_fields(_written_models(input_serializers)) >= NOT_STORED_AS_SENT


def test_a_field_without_the_column_limit_or_with_a_larger_one_is_reported():
    class Subscription(serializers.ModelSerializer):
        licenseCategory = serializers.CharField(source="license_category")
        city = serializers.CharField(max_length=500)
        name = serializers.CharField(max_length=120)

        class Meta:
            model = DriverZoneLegalUpdateSubscription
            fields = ("licenseCategory", "city", "name")

    class Report(serializers.Serializer):
        contactEmail = serializers.EmailField()
        appVersion = serializers.CharField(max_length=32)

    found = {
        offender.rsplit(".", 1)[1]
        for offender in _unlimited_text_fields(
            {Subscription: DriverZoneLegalUpdateSubscription, Report: SupportReport}
        )
    }

    assert found == {"licenseCategory", "city", "contactEmail"}
