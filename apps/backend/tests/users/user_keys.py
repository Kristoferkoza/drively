from django.apps import apps
from django.conf import settings


def keys_to_a_user() -> set[str]:
    """Every foreign key to the user model, as ``app.Model.field``."""
    user_model = apps.get_model(settings.AUTH_USER_MODEL)
    return {
        f"{model._meta.label}.{field.name}"
        for model in apps.get_models()
        for field in model._meta.concrete_fields
        if field.is_relation and field.related_model is user_model
    }
