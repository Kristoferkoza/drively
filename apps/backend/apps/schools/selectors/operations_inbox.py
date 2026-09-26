"""Read model for the school operational inbox: one item shape, one bucket engine.

No provider invents its own window, and every one re-queries live state, so a cause that was dealt with disappears on its own and there is no resolved flag to keep.
"""

from __future__ import annotations

from collections import Counter
from datetime import UTC, datetime, time, timedelta

from django.utils import timezone

from ..capabilities import can_manage_student_assignments, has_capability
from ..models import (
    CourseEnrollmentStatus,
    CourseExam,
    CourseExamStatus,
    CourseRequirementStatus,
    DrivingLesson,
    InstructorAssignmentProposal,
    LessonEntryAmendment,
    LessonEntryAmendmentStatus,
    SchoolStaffMembership,
    SchoolStaffMembershipStatus,
    SchoolVehicle,
)
from ..models.choices import (
    LessonDocumentationReminderLevel,
    LessonOfficialEntryStatus,
    OperationsInboxBucket,
    OperationsInboxEventType,
)
from ..presenters.users import get_user_display_name
from ..services.lesson_documentation.access import (
    apply_outstanding_documentation_scope,
    can_correct_lesson_official_entry,
)
from .lesson_documentation import (
    entry_due_level,
    entry_reminder_due_at,
    outstanding_official_entries,
)
from .lessons import awaiting_settlement_q
from .staff import apply_staff_scope
from .students import active_instructor_proposal_q


def _current_week_end(now):
    today = timezone.localdate(now)
    return today - timedelta(days=today.weekday()) + timedelta(days=6)


def bucket_for_due_at(due_at, *, now):
    """Return ``(bucket, urgent)`` for a dated item."""

    if due_at < now:
        return OperationsInboxBucket.OVERDUE, True
    today = timezone.localdate(now)
    due_date = timezone.localdate(due_at)
    if due_date == today:
        bucket = OperationsInboxBucket.TODAY
    elif due_date <= _current_week_end(now):
        bucket = OperationsInboxBucket.THIS_WEEK
    else:
        bucket = OperationsInboxBucket.LATER
    urgent = due_at - now <= timedelta(hours=24)
    return bucket, urgent


def _person(user):
    if user is None:
        return None
    name = get_user_display_name(user)
    return {"uuid": user.uuid, "name": name}


def _owner(instructor_membership):
    if instructor_membership is None:
        return None
    person = _person(instructor_membership.user)
    return {"membershipUuid": person["uuid"], "name": person["name"]}


def _vehicle(vehicle):
    """Identify the vehicle a document-expiry item is about.

    A vehicle has no responsible staff member to ride in, so without this two due on one date are two identical rows.
    """
    return {
        "uuid": vehicle.uuid,
        "brand": vehicle.brand,
        "model": vehicle.model,
        "registrationNumber": vehicle.registration_number,
    }


def _build_item(
    *,
    event_type,
    bucket,
    urgent,
    due_at,
    state_since,
    title,
    subject_type,
    subject_uuid,
    student,
    instructor,
    owner,
    enrollment_uuid=None,
    vehicle=None,
):
    return {
        "id": f"{event_type}:{subject_uuid}",
        "eventType": event_type,
        "bucket": bucket,
        "urgent": urgent,
        "dueAt": due_at,
        "stateSince": state_since,
        "title": title,
        "subjectType": subject_type,
        "subjectUuid": subject_uuid,
        # Every write here is addressed through the enrolment, so an item without
        # one can be opened but never acted on, and a client needs to know that.
        "enrollmentUuid": enrollment_uuid,
        "student": student,
        "instructor": instructor,
        "owner": owner,
        # Present only on VEHICLE_DOCUMENT_EXPIRING, where the subject is a
        # vehicle rather than a person.
        "vehicle": vehicle,
    }


def _documentation_entry_item(entry, *, event_type, title, now):
    due_at = entry_reminder_due_at(entry)
    level = entry_due_level(entry, now=now)
    if level == LessonDocumentationReminderLevel.MANAGER_ESCALATION:
        bucket, urgent = OperationsInboxBucket.OVERDUE, True
    elif level == LessonDocumentationReminderLevel.INSTRUCTOR_OVERDUE:
        bucket, urgent = OperationsInboxBucket.TODAY, True
    else:
        in_week = timezone.localdate(due_at) <= _current_week_end(now)
        bucket = OperationsInboxBucket.THIS_WEEK if in_week else OperationsInboxBucket.LATER
        urgent = False

    instructor_membership = entry.lesson.instructor if entry.lesson_id else None
    student_user = entry.enrollment.user if entry.enrollment_id else None
    return _build_item(
        event_type=event_type,
        bucket=bucket,
        urgent=urgent,
        due_at=due_at,
        state_since=entry.ended_at,
        title=title,
        subject_type="lesson_official_entry",
        subject_uuid=entry.uuid,
        student=_person(student_user),
        instructor=_person(instructor_membership.user) if instructor_membership else None,
        owner=_owner(instructor_membership),
    )


def _has_documentation_permission(membership):
    return has_capability(membership, "action:view_lesson_documentation")


def _outstanding_entries_for(membership, *, status, now):
    queryset = (
        outstanding_official_entries(now=now)
        .filter(school=membership.school, status=status)
        .select_related("lesson__instructor__user", "enrollment__user")
    )
    # Same instructor scope as the outstanding list: a teach-only member
    # sees only their own lessons' documentation items, not the whole school's PII.
    return apply_outstanding_documentation_scope(queryset, membership)


def _lesson_documentation_missing_items(membership, *, now):
    entries = _outstanding_entries_for(membership, status=LessonOfficialEntryStatus.DRAFT, now=now)
    return [
        _documentation_entry_item(
            entry,
            event_type=OperationsInboxEventType.LESSON_DOCUMENTATION_MISSING,
            title="Brak dokumentacji jazdy",
            now=now,
        )
        for entry in entries
    ]


def _lesson_signature_missing_items(membership, *, now):
    entries = _outstanding_entries_for(
        membership, status=LessonOfficialEntryStatus.COMPLETED, now=now
    )
    return [
        _documentation_entry_item(
            entry,
            event_type=OperationsInboxEventType.LESSON_SIGNATURE_MISSING,
            title="Brak podpisu dokumentacji",
            now=now,
        )
        for entry in entries
    ]


def _lesson_amendment_pending_item(amendment, *, now):
    lesson = amendment.lesson
    # Waiting since it was asked for: a correction nobody decided since
    # yesterday already holds the official record back.
    bucket, urgent = bucket_for_due_at(amendment.created_at, now=now)
    return _build_item(
        event_type=OperationsInboxEventType.LESSON_AMENDMENT_PENDING,
        bucket=bucket,
        urgent=urgent,
        due_at=amendment.created_at,
        state_since=amendment.created_at,
        title=f"Korekta wpisu do rozpatrzenia: {amendment.field_label}",
        enrollment_uuid=lesson.enrollment.uuid if lesson.enrollment_id else None,
        subject_type="driving_lesson",
        subject_uuid=lesson.uuid,
        student=_person(lesson.enrollment.user) if lesson.enrollment_id else None,
        instructor=_person(lesson.instructor.user) if lesson.instructor_id else None,
        owner=_owner(lesson.instructor),
    )


def _lesson_amendment_pending_items(membership, *, now):
    amendments = (
        LessonEntryAmendment.objects.filter(
            school=membership.school,
            status=LessonEntryAmendmentStatus.PENDING,
        )
        .select_related("lesson__enrollment__user", "lesson__instructor__user")
        .order_by("created_at", "id")
    )
    # Only the people who may decide it: the same predicate the approve and
    # reject endpoints ask, branch and own-lesson scope included.
    return [
        _lesson_amendment_pending_item(amendment, now=now)
        for amendment in amendments
        if can_correct_lesson_official_entry(membership, amendment.lesson)
    ]


def _has_instructor_proposal_permission(membership):
    return can_manage_student_assignments(membership)


def _instructor_proposal_item(proposal, *, now):
    bucket, urgent = bucket_for_due_at(proposal.expires_at, now=now)
    return _build_item(
        event_type=OperationsInboxEventType.INSTRUCTOR_PROPOSAL_PENDING,
        bucket=bucket,
        urgent=urgent,
        due_at=proposal.expires_at,
        state_since=proposal.created_at,
        title="Propozycja instruktora bez odpowiedzi",
        enrollment_uuid=proposal.enrollment.uuid,
        subject_type="instructor_assignment_proposal",
        subject_uuid=proposal.uuid,
        student=_person(proposal.enrollment.user),
        instructor=_person(proposal.proposed_instructor.user),
        owner=_owner(proposal.proposed_instructor),
    )


def _instructor_proposal_pending_items(membership, *, now):
    proposals = (
        InstructorAssignmentProposal.objects.filter(
            active_instructor_proposal_q(now),
            school=membership.school,
        )
        .select_related("enrollment__user", "proposed_instructor__user")
        .order_by("expires_at", "created_at", "id")
    )
    return [_instructor_proposal_item(proposal, now=now) for proposal in proposals]


def _student_waiting_for_instructor_item(enrollment, *, now):
    """A student who started training and still has nobody teaching them.

    The start date is the due date: a course running without an instructor is already late.
    """
    started_at = enrollment.started_at
    due_at = datetime.combine(started_at, time.min, tzinfo=UTC) if started_at else None
    if due_at is None:
        bucket, urgent = OperationsInboxBucket.LATER, False
    else:
        bucket, urgent = bucket_for_due_at(due_at, now=now)

    preferred = enrollment.preferred_instructor
    return _build_item(
        event_type=OperationsInboxEventType.STUDENT_WAITING_FOR_INSTRUCTOR,
        bucket=bucket,
        urgent=urgent,
        due_at=due_at,
        state_since=due_at,
        title="Kursant czeka na instruktora",
        subject_type="course_enrollment",
        subject_uuid=enrollment.uuid,
        student=_person(enrollment.user),
        # The preferred instructor is who the student asked for, not who teaches
        # them, naming them here is what makes the row actionable in one step.
        instructor=_person(preferred.user) if preferred else None,
        owner=None,
    )


def _student_waiting_for_instructor_items(membership, *, now):
    from .students import get_school_waiting_instructor_enrollments

    enrollments = get_school_waiting_instructor_enrollments(membership).select_related(
        "user", "preferred_instructor__user"
    )
    return [_student_waiting_for_instructor_item(enrollment, now=now) for enrollment in enrollments]


def _student_without_first_lesson_item(enrollment, *, now):
    """An assigned student whose practice has not started yet.

    The clock runs from the assignment, because before that the other row covers it.
    """
    assigned_at = enrollment.assigned_instructor_at
    bucket, urgent = (
        bucket_for_due_at(assigned_at, now=now)
        if assigned_at
        else (OperationsInboxBucket.LATER, False)
    )
    instructor = enrollment.assigned_instructor
    return _build_item(
        event_type=OperationsInboxEventType.STUDENT_WITHOUT_FIRST_LESSON,
        bucket=bucket,
        urgent=urgent,
        due_at=assigned_at,
        state_since=assigned_at,
        title="Kurs bez pierwszej jazdy",
        subject_type="course_enrollment",
        subject_uuid=enrollment.uuid,
        student=_person(enrollment.user),
        instructor=_person(instructor.user) if instructor else None,
        owner=_owner(instructor),
    )


def _student_without_first_lesson_items(membership, *, now):
    # The selector already carries the capability rule for this view, so the
    # provider gate above stays coarse on purpose: one copy of the policy.
    from .dashboard.students import get_enrollments_without_first_lesson

    enrollments = (
        get_enrollments_without_first_lesson(membership)
        .select_related("user", "assigned_instructor__user")
        .order_by("assigned_instructor_at", "started_at", "id")
    )
    return [_student_without_first_lesson_item(enrollment, now=now) for enrollment in enrollments]


def _has_school_lesson_permission(membership):
    return has_capability(membership, "lessons:view")


def _lesson_requires_settlement_item(lesson, *, now):
    bucket, urgent = bucket_for_due_at(lesson.ends_at, now=now)
    student_user = lesson.enrollment.user if lesson.enrollment_id else None
    instructor_membership = lesson.instructor
    return _build_item(
        event_type=OperationsInboxEventType.LESSON_REQUIRES_SETTLEMENT,
        bucket=bucket,
        urgent=urgent,
        due_at=lesson.ends_at,
        state_since=lesson.ends_at,
        title="Jazda do rozliczenia",
        subject_type="driving_lesson",
        subject_uuid=lesson.uuid,
        student=_person(student_user),
        instructor=_person(instructor_membership.user) if instructor_membership else None,
        owner=_owner(instructor_membership),
    )


def _lesson_requires_settlement_items(membership, *, now):
    lessons = (
        DrivingLesson.objects.filter(awaiting_settlement_q(now), school=membership.school)
        .select_related("enrollment__user", "instructor__user")
        .order_by("ends_at", "id")
    )
    return [_lesson_requires_settlement_item(lesson, now=now) for lesson in lessons]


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
    exams = (
        CourseExam.objects.filter(
            school=membership.school,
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


def _date_to_due_at(value):
    return timezone.make_aware(datetime.combine(value, time.min))


def _vehicle_document_item(vehicle, *, qualifier, valid_until, title, now):
    due_at = _date_to_due_at(valid_until)
    bucket, urgent = bucket_for_due_at(due_at, now=now)
    return {
        **_build_item(
            event_type=OperationsInboxEventType.VEHICLE_DOCUMENT_EXPIRING,
            bucket=bucket,
            urgent=urgent,
            due_at=due_at,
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
    vehicles = SchoolVehicle.objects.filter(school=membership.school, is_active=True)
    items = []
    for vehicle in vehicles:
        if vehicle.inspection_valid_until is not None:
            items.append(
                _vehicle_document_item(
                    vehicle,
                    qualifier="inspection",
                    valid_until=vehicle.inspection_valid_until,
                    title="Kończy się ważność przeglądu",
                    now=now,
                )
            )
        if vehicle.insurance_valid_until is not None:
            items.append(
                _vehicle_document_item(
                    vehicle,
                    qualifier="insurance",
                    valid_until=vehicle.insurance_valid_until,
                    title="Kończy się ważność ubezpieczenia",
                    now=now,
                )
            )
        if vehicle.autocasco_valid_until is not None:
            items.append(
                _vehicle_document_item(
                    vehicle,
                    qualifier="autocasco",
                    valid_until=vehicle.autocasco_valid_until,
                    title="Kończy się ważność autocasco (AC)",
                    now=now,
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


PROVIDERS = {
    OperationsInboxEventType.LESSON_DOCUMENTATION_MISSING: (
        _has_documentation_permission,
        _lesson_documentation_missing_items,
    ),
    OperationsInboxEventType.LESSON_SIGNATURE_MISSING: (
        _has_documentation_permission,
        _lesson_signature_missing_items,
    ),
    OperationsInboxEventType.LESSON_AMENDMENT_PENDING: (
        _has_documentation_permission,
        _lesson_amendment_pending_items,
    ),
    OperationsInboxEventType.STUDENT_WAITING_FOR_INSTRUCTOR: (
        _has_instructor_proposal_permission,
        _student_waiting_for_instructor_items,
    ),
    OperationsInboxEventType.STUDENT_WITHOUT_FIRST_LESSON: (
        _has_school_lesson_permission,
        _student_without_first_lesson_items,
    ),
    OperationsInboxEventType.INSTRUCTOR_PROPOSAL_PENDING: (
        _has_instructor_proposal_permission,
        _instructor_proposal_pending_items,
    ),
    OperationsInboxEventType.LESSON_REQUIRES_SETTLEMENT: (
        _has_school_lesson_permission,
        _lesson_requires_settlement_items,
    ),
    OperationsInboxEventType.EXAM_UPCOMING: (
        _has_exam_permission,
        _exam_upcoming_items,
    ),
    OperationsInboxEventType.VEHICLE_DOCUMENT_EXPIRING: (
        _has_vehicle_permission,
        _vehicle_document_expiring_items,
    ),
    OperationsInboxEventType.STAFF_CERTIFICATE_EXPIRING: (
        _has_staff_permission,
        _staff_certificate_expiring_items,
    ),
    OperationsInboxEventType.STUDENT_MEDICAL_CERTIFICATE_EXPIRING: (
        _has_student_permission,
        _student_medical_certificate_expiring_items,
    ),
}


_BUCKET_ORDER = {
    OperationsInboxBucket.OVERDUE: 0,
    OperationsInboxBucket.TODAY: 1,
    OperationsInboxBucket.THIS_WEEK: 2,
    OperationsInboxBucket.LATER: 3,
}
_UNDATED_PLACEHOLDER = datetime.min.replace(tzinfo=UTC)


def _ordering_key(item):
    """Most pressing first: bucket, then urgency, then the due date itself.

    An undated item sorts last inside its bucket, because there is no date to act on.
    """
    due_at = item["dueAt"]
    return (
        _BUCKET_ORDER.get(item["bucket"], len(_BUCKET_ORDER)),
        0 if item["urgent"] else 1,
        due_at is None,
        due_at or _UNDATED_PLACEHOLDER,
        item["id"],
    )


def _build_counts(items):
    """Counts per bucket and per event type, plus the cross-cutting urgent one.

    Values in a list rather than dictionary keys, because the client camel-cases every key and a lookup by the enum value would then read zero.
    """
    bucket_counter = Counter(item["bucket"] for item in items)
    type_counter = Counter(item["eventType"] for item in items)
    return {
        "byBucket": [
            {"bucket": bucket, "count": count} for bucket, count in bucket_counter.items()
        ],
        "byType": [
            {"eventType": event_type, "count": count} for event_type, count in type_counter.items()
        ],
        "urgent": sum(1 for item in items if item["urgent"]),
        "total": len(items),
    }


def build_school_operations_inbox(membership, *, bucket=None, urgent_only=False):
    """Build the operations inbox read model for one staff membership.

    The filters narrow ``items`` while ``counts`` stay unfiltered, because they label the filter controls and a count shrinking with its own filter would say there is nothing left to look at.
    """

    now = timezone.now()
    items = []
    for permission_check, provider in PROVIDERS.values():
        if not permission_check(membership):
            continue
        items.extend(provider(membership, now=now))

    items.sort(key=_ordering_key)
    counts = _build_counts(items)

    if bucket is not None:
        items = [item for item in items if item["bucket"] == bucket]
    if urgent_only:
        items = [item for item in items if item["urgent"]]

    # Per bucket after the filters and before paging: what a bucket's heading says it holds.
    return {
        "items": items,
        "counts": counts,
        "totalCount": len(items),
        "totalByBucket": _build_counts(items)["byBucket"],
    }
