"""Django admin registrations for the users app."""

from importlib import import_module

for module_name in ("users", "audit", "email_events", "notifications", "social_auth"):
    import_module(f"{__name__}.{module_name}")
