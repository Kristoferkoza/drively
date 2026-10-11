"""Serializer helpers for course instructor preference and assignment."""

from ...presenters.users import get_user_display_name


def get_enrollment_instructor_payload(enrollment, viewer_membership=None):
    assigned_instructor = getattr(enrollment, "assigned_instructor", None)
    if assigned_instructor is not None:
        name = get_user_display_name(assigned_instructor.user)
        phone = assigned_instructor.user.phone or None
        uuid = str(assigned_instructor.user.uuid)
        assigned = True
    elif enrollment.instructor_name:
        name = enrollment.instructor_name
        phone = enrollment.instructor_phone or None
        uuid = None
        assigned = True
    else:
        name = "Instruktor nieprzypisany"
        phone = None
        uuid = None
        assigned = False

    preferred_instructor = getattr(enrollment, "preferred_instructor", None)
    preferred_name = enrollment.preferred_instructor_name
    preferred_uuid = None
    if preferred_instructor is not None:
        preferred_uuid = str(preferred_instructor.user.uuid)
        preferred_name = preferred_name or get_user_display_name(preferred_instructor.user)

    return {
        "uuid": uuid,
        "name": name,
        "phone": phone,
        "assigned": assigned,
        "assignedAt": enrollment.assigned_instructor_at,
        "preferred": {
            "uuid": preferred_uuid,
            "name": preferred_name,
            "selected": bool(preferred_uuid or preferred_name),
        },
        "assignmentNote": enrollment.instructor_assignment_note,
        # The assigned instructor is the person reading the card: no button to
        # call themselves.
        "isViewer": bool(
            assigned_instructor is not None
            and viewer_membership is not None
            and assigned_instructor.pk == viewer_membership.pk
        ),
    }
