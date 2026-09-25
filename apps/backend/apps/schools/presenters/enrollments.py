def build_enrollment_progress(enrollment, theory_summary, **practice_extra):
    """Progress per requirement, ``theory_summary`` being ``get_theory_attendance_summary``'s answer.

    The register's hours win, as at the certificate gate and at closure, and theory_done stands in only for a school that keeps no register.
    """
    _, theory_total, theory_hours = theory_summary
    return {
        "theory": {
            "done": theory_hours if theory_total else enrollment.theory_done,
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
