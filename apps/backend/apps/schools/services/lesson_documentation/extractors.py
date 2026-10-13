from apps.common.aware_datetimes import to_real_utc

from ...presenters.users import get_user_display_name


def _get_student_snapshot(lesson):
    student = lesson.get_student()
    if student is None:
        return ""
    return get_user_display_name(student)


def _get_instructor_name(lesson):
    if lesson.instructor_id:
        return get_user_display_name(lesson.instructor.user)
    if lesson.enrollment_id:
        return lesson.enrollment.instructor_name or ""
    return ""


def _get_instructor_record_number(lesson):
    if not lesson.instructor_id:
        return ""
    return lesson.instructor.instructor_record_number or ""


def _get_vehicle_registration(lesson):
    if not lesson.vehicle_id:
        return ""
    return lesson.vehicle.registration_number or ""


def _get_duration_minutes(lesson) -> int:
    return _get_duration_minutes_from_times(lesson.starts_at, lesson.ends_at)


def _get_duration_minutes_from_times(started_at, ended_at) -> int:
    duration = to_real_utc(ended_at) - to_real_utc(started_at)
    return max(1, int(duration.total_seconds() // 60))
