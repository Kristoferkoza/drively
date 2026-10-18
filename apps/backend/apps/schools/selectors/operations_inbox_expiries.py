from __future__ import annotations

from ..capabilities import has_capability
from ..models import (
    CourseEnrollmentStatus,
    CourseExam,
    CourseExamStatus,
    CourseRequirementStatus,
    OperationsInboxBucket,
    OperationsInboxEventType,
    SchoolStaffMembership,
    SchoolStaffMembershipStatus,
)
from .operations_inbox_items import (
    _build_item,
    _date_to_due_at,
    _owner,
    _person,
    _vehicle,
    bucket_for_due_at,
)
from .staff import apply_staff_scope
from .vehicles import MISSING_VEHICLE_DOCUMENT_TITLES, VEHICLE_DOCUMENTS, get_scoped_fleet


def _has_exam_permission(membership):
    return has_capability(membership, "exams:view")


def _exam_upcoming_item(exam, *, now):
    bucket, urgent = bucket_for_due_at(exam.scheduled_at, now=now)
    owner_membership = exam.enrollment.assigned_instructor if exam.enrollment_id else None
    return _build_item(
        event_type=OperationsInboxEventType.EXAM_UPCOMING,
        bucket=bucket,
        urgent=urgent,
        due_at=exam.scheduled_at,
        state_since=exam.created_at,
        title="Zbliżający się egzamin",
        subject_type="course_exam",
        subject_uuid=exam.uuid,
        student=_person(exam.enrollment.user) if exam.enrollment_id else None,
        instructor=_person(owner_membership.user) if owner_membership else None,
        owner=_owner(owner_membership),
    )


def _exam_upcoming_items(membership, *, now):
    from .students import get_scoped_enrollment_ids

    exams = (
        CourseExam.objects.filter(
            school=membership.school,
            enrollment__in=get_scoped_enrollment_ids(membership),
            status=CourseExamStatus.SCHEDULED,
            scheduled_at__isnull=False,
            scheduled_at__gte=now,
        )
        .select_related("enrollment__user", "enrollment__assigned_instructor__user")
        .order_by("scheduled_at", "id")
    )
    return [_exam_upcoming_item(exam, now=now) for exam in exams]


def _has_vehicle_permission(membership):
    return has_capability(membership, "vehicles:view")


def _vehicle_document_item(vehicle, *, qualifier, valid_until, title, now):
    # A missing date has nothing to be late against, so it waits with the other undated work.
    due_at = _date_to_due_at(valid_until) if valid_until else None
    if due_at is None:
        bucket, urgent = OperationsInboxBucket.LATER, False
    else:
        bucket, urgent = bucket_for_due_at(due_at, now=now)
    return {
        **_build_item(
            event_type=OperationsInboxEventType.VEHICLE_DOCUMENT_EXPIRING,
            bucket=bucket,
            urgent=urgent,
            due_at=due_at,
            due_date_only=True,
            state_since=None,
            title=title,
            subject_type="school_vehicle",
            subject_uuid=vehicle.uuid,
            student=None,
            instructor=None,
            # A vehicle document has no single responsible staff member by
            # default -- an explicit engineering default, not a product rule.
            owner=None,
            vehicle=_vehicle(vehicle),
        ),
        "id": f"{OperationsInboxEventType.VEHICLE_DOCUMENT_EXPIRING}:{vehicle.uuid}:{qualifier}",
    }


def _vehicle_document_expiring_items(membership, *, now):
    """Every paper of the fleet the fleet list shows, a car in service included.

    A missing inspection or OC date is a case of its own, titled as missing; a missing autocasco is not, since it is optional.
    """
    items = []
    for vehicle in get_scoped_fleet(membership):
        for code, _label, field, expiring_title in VEHICLE_DOCUMENTS:
            valid_until = getattr(vehicle, field)
            title = expiring_title if valid_until else MISSING_VEHICLE_DOCUMENT_TITLES.get(code)
            if title is None:
                continue
            items.append(
                _vehicle_document_item(
                    vehicle, qualifier=code, valid_until=valid_until, title=title, now=now
                )
            )
    return items


def _staff_certificate_item(membership, *, qualifier, valid_until, title, now):
    due_at = _date_to_due_at(valid_until)
    bucket, urgent = bucket_for_due_at(due_at, now=now)
    return {
        **_build_item(
            event_type=OperationsInboxEventType.STAFF_CERTIFICATE_EXPIRING,
            bucket=bucket,
            urgent=urgent,
            due_at=due_at,
            due_date_only=True,
            state_since=None,
            title=title,
            subject_type="school_staff_membership",
            subject_uuid=membership.user.uuid,
            student=None,
            instructor=_person(membership.user),
            owner=_owner(membership),
        ),
        "id": (
            f"{OperationsInboxEventType.STAFF_CERTIFICATE_EXPIRING}:"
            f"{membership.user.uuid}:{qualifier}"
        ),
    }


def _has_staff_permission(membership):
    return has_capability(membership, "staff:view")


def _staff_certificate_expiring_items(membership, *, now):
    """Instructor certificates about to lapse, which an inspection should not be first to say.

    An empty field means "not tracked" rather than expired, and the staff scope applies here too, so nobody gains a colleague's health-adjacent dates.
    """
    staff = apply_staff_scope(
        SchoolStaffMembership.objects.filter(
            school=membership.school,
            status=SchoolStaffMembershipStatus.ACTIVE,
        ).select_related("user"),
        membership,
    )

    fields = (
        ("medical", "medical_exam_valid_until", "Kończy się ważność badań lekarskich"),
        (
            "psychological",
            "psychological_exam_valid_until",
            "Kończy się ważność badań psychologicznych",
        ),
        (
            "licence",
            "instructor_licence_valid_until",
            "Kończy się ważność legitymacji instruktora",
        ),
    )

    items = []
    for staff_membership in staff:
        for qualifier, field, title in fields:
            valid_until = getattr(staff_membership, field)
            if valid_until is None:
                continue
            items.append(
                _staff_certificate_item(
                    staff_membership,
                    qualifier=qualifier,
                    valid_until=valid_until,
                    title=title,
                    now=now,
                )
            )
    return items


def _has_student_permission(membership):
    return has_capability(membership, "students:view")


def _student_medical_certificate_expiring_item(requirement_status, *, now):
    enrollment = requirement_status.enrollment
    due_at = _date_to_due_at(requirement_status.medical_certificate_valid_until)
    bucket, urgent = bucket_for_due_at(due_at, now=now)
    instructor = enrollment.assigned_instructor
    return {
        **_build_item(
            event_type=OperationsInboxEventType.STUDENT_MEDICAL_CERTIFICATE_EXPIRING,
            bucket=bucket,
            urgent=urgent,
            due_at=due_at,
            due_date_only=True,
            state_since=None,
            title="Kończy się ważność orzeczenia lekarskiego",
            subject_type="course_enrollment",
            subject_uuid=enrollment.uuid,
            enrollment_uuid=enrollment.uuid,
            student=_person(enrollment.user),
            instructor=_person(instructor.user) if instructor else None,
            owner=_owner(instructor),
        ),
        "id": (
            f"{OperationsInboxEventType.STUDENT_MEDICAL_CERTIFICATE_EXPIRING}:{enrollment.uuid}"
        ),
    }


def _student_medical_certificate_expiring_items(membership, *, now):
    """A candidate's medical certificate about to lapse.

    An empty field means "not tracked", and the same scope the documents list uses applies, so nobody gains another candidate's health-adjacent date.
    """
    from .students import get_scoped_enrollment_ids

    requirement_statuses = CourseRequirementStatus.objects.filter(
        enrollment_id__in=get_scoped_enrollment_ids(membership),
        enrollment__status=CourseEnrollmentStatus.ACTIVE,
        medical_certificate_valid_until__isnull=False,
    ).select_related("enrollment__user", "enrollment__assigned_instructor__user")
    return [
        _student_medical_certificate_expiring_item(requirement_status, now=now)
        for requirement_status in requirement_statuses
    ]
