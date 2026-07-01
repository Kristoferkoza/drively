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
    duration = lesson.ends_at - lesson.starts_at
    return max(1, int(duration.total_seconds() // 60))


def _get_duration_minutes_from_times(started_at, ended_at) -> int:
    duration = ended_at - started_at
    return max(1, int(duration.total_seconds() // 60))
