from ..selectors.theory import measured_theory_hours


def build_enrollment_progress(enrollment, theory_summary, **practice_extra):
    """Progress per requirement, ``theory_summary`` being ``get_theory_attendance_summary``'s answer."""
    return {
        "theory": {
            "done": measured_theory_hours(enrollment, theory_summary),
            "required": enrollment.theory_required,
        },
        "firstAid": {
            "done": enrollment.first_aid_done,
            "required": enrollment.first_aid_required,
        },
        "practice": {
            "done": enrollment.practice_done,
            "required": enrollment.practice_required,
            **practice_extra,
        },
    }
