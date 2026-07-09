from apps.driver_zone.models import DriverZoneExamMistake


def get_active_driver_zone_exam_mistakes():
    return DriverZoneExamMistake.objects.filter(is_active=True).order_by(
        "order",
        "title",
    )
