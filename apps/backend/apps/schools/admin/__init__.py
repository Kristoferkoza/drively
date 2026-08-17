"""Django admin registrations for the schools app."""

from importlib import import_module

for module_name in (
    "schools",
    "courses",
    "lessons",
    "documents",
    "exams",
    "staff",
    "vehicles",
    "reviews",
    "services",
    "leads",
    "student_leads",
):
    import_module(f"{__name__}.{module_name}")
