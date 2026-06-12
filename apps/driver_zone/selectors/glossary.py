from apps.driver_zone.models import DriverZoneGlossaryTerm


def get_active_driver_zone_glossary_terms():
    return DriverZoneGlossaryTerm.objects.filter(is_active=True).order_by("order", "term")
