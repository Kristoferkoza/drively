from .models import LicenseCategory


def active_categories():
    return LicenseCategory.objects.filter(is_active=True).order_by("display_order", "code")
