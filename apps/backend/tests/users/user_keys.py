import re

from django.apps import apps
from django.conf import settings
from django.db import models

# A column named like one of these holds a copy of a person's name or contact.
_COPY_NAME = re.compile(r"email|phone|_name")


def keys_to_a_user() -> set[str]:
    """Every foreign key to the user model, as ``app.Model.field``."""
    user_model = apps.get_model(settings.AUTH_USER_MODEL)
    return {
        f"{model._meta.label}.{field.name}"
        for model in apps.get_models()
        for field in model._meta.concrete_fields
        if field.is_relation and field.related_model is user_model
    }


def personal_copies() -> set[str]:
    """Every text column of an app model named like a copy of a name or a contact."""
    return {
        f"{model._meta.label}.{field.name}"
        for model in apps.get_models()
        if model.__module__.startswith("apps.")
        for field in model._meta.concrete_fields
        if isinstance(field, models.CharField | models.TextField) and _COPY_NAME.search(field.name)
    }
