from datetime import date, timedelta

from django.contrib.auth import get_user_model
from django.core.management.base import CommandError

from apps.schools.models import (
    DrivingSchool,
    InstructorAssignmentProposal,
    SchoolCourseOffer,
    SchoolStaffJoinRequest,
    SchoolStaffJoinRequestStatus,
    SchoolStaffMembership,
    SchoolStaffMembershipStatus,
)
from apps.schools.permissions import (
    EMPTY_WORK_PERMISSIONS,
    INSTRUCTOR_WORK_PERMISSIONS,
    MANAGER_WORK_PERMISSIONS,
)
from apps.schools.services.instructor_proposals import create_instructor_assignment_proposal
from apps.schools.services.student_instructors import assign_course_instructor

from .announcements import create_demo_announcements
from .availability import create_demo_availability
from .background import create_demo_background_operations
from .branches import (
    assign_demo_branch_scope,
    create_demo_branches,
    create_demo_single_branch_school,
)
from .constants import (
    DOCS_CLERK_USER_EMAIL,
    IDLE_INSTRUCTOR_USER_EMAIL,
    PRICING_CLERK_USER_EMAIL,
)
from .documents import create_demo_readiness
from .enrollments import close_demo_enrollments, create_demo_enrollments
from .exams import create_demo_course_exams
from .lessons import create_demo_lessons
from .notifications import (
    create_demo_notifications,
    latest_notification_id,
    register_notifications_created_since,
)
from .payments import create_demo_payments
from .registry import register
from .time_helpers import demo_datetime_at
from .users import create_demo_user
from .vehicles import create_demo_vehicle_operations

DEMO_MANAGED_SCHOOL_NAME = "AUTOWERA"
DEMO_MANAGED_SCHOOL_SLUG = "warszawa-autowera"
DEMO_SECONDARY_SCHOOL_NAME = "OSK Bulwar"
DEPRECATED_DEMO_SCHOOL_LOOKUPS = (
    {"name": "OSK AutoStart", "city": "Kraków"},
    {"name": "OSK AutoStart Warszawa", "city": "Warszawa"},
    {"name": "Ośrodek Szkolenia Kierowców V-Max", "city": "Warszawa"},
)


def delete_deprecated_demo_schools() -> None:
    for lookup in DEPRECATED_DEMO_SCHOOL_LOOKUPS:
        DrivingSchool.objects.filter(**lookup).delete()


def get_demo_secondary_school() -> DrivingSchool:
    try:
        return DrivingSchool.objects.get(
            name=DEMO_SECONDARY_SCHOOL_NAME,
            city="Warszawa",
        )
    except DrivingSchool.DoesNotExist as exc:
        raise CommandError(
            f"Demo multi-school instructor workflow requires {DEMO_SECONDARY_SCHOOL_NAME} "
            "from the real Warsaw seed. Run seed_school_course_offers before "
            "seed_demo_data or omit --skip-offers."
        ) from exc


def get_demo_managed_school(*, slug: str = DEMO_MANAGED_SCHOOL_SLUG) -> DrivingSchool:
    try:
        return DrivingSchool.objects.get(slug=slug)
    except DrivingSchool.DoesNotExist as exc:
        raise CommandError(
            f"Demo school workflow requires a real school with slug '{slug}'. Run "
            "seed_school_course_offers before seed_demo_data or omit --skip-offers, "
            "or pass --demo-school with a slug from a seeded real school."
        ) from exc


def get_demo_course_offer(*, school: DrivingSchool, category: str) -> SchoolCourseOffer:
    offer = (
        SchoolCourseOffer.objects.filter(
            school=school,
            category__code=category,
            is_active=True,
            accepts_enrollments=True,
        )
        .order_by("base_price", "name")
        .first()
    )
    if offer is None:
        raise CommandError(
            f"Demo school workflow requires an active {category} offer for "
            f"{school.name} (slug '{school.slug}')."
        )
    return offer


def get_demo_course_offers(*, school: DrivingSchool) -> dict[str, SchoolCourseOffer]:
    return {
        "a": get_demo_course_offer(school=school, category="A"),
        "b": get_demo_course_offer(school=school, category="B"),
    }


def create_demo_school_data(
    *,
    student,
    enrolled,
    paperwork,
    exam_ready,
    failed_exam,
    passed,
    owner,
    manager,
    instructor,
    instructor_two_schools,
    support,
    candidate,
    now,
    demo_school_slug: str = DEMO_MANAGED_SCHOOL_SLUG,
):
    delete_deprecated_demo_schools()

    school = get_demo_managed_school(slug=demo_school_slug)
    secondary_school = get_demo_secondary_school()
    offers = get_demo_course_offers(school=school)
    scenario_key = f"demo:school:{demo_school_slug}"
    notification_watermark = latest_notification_id()
    create_demo_vehicle_operations(school=school, now=now)

    enrollments = create_demo_enrollments(
        student=student,
        enrolled=enrolled,
        paperwork=paperwork,
        exam_ready=exam_ready,
        failed_exam=failed_exam,
        passed=passed,
        school=school,
        offers=offers,
        now=now,
    )
    for enrollment in enrollments.values():
        register(scenario_key, enrollment)

    memberships = create_demo_staff_memberships(
        student=student,
        owner=owner,
        manager=manager,
        instructor=instructor,
        instructor_two_schools=instructor_two_schools,
        support=support,
        school=school,
        secondary_school=secondary_school,
        now=now,
    )
    for membership in memberships.values():
        register(scenario_key, membership)

    create_demo_limited_role_staff(school=school, scenario_key=scenario_key)

    create_demo_instructor_assignments(
        enrollments=enrollments,
        memberships=memberships,
        changed_by=manager,
    )
    close_demo_enrollments(enrollments=enrollments, now=now)
    create_demo_instructor_assignment_proposals(
        enrollments=enrollments,
        memberships=memberships,
        changed_by=manager,
        now=now,
        scenario_key=scenario_key,
    )

    create_demo_announcements(
        school=school,
        author=manager,
        now=now,
        scenario_key=scenario_key,
    )
    create_demo_join_requests(
        candidate=candidate,
        passed=passed,
        school=school,
        scenario_key=scenario_key,
    )
    create_demo_payments(
        enrollments=list(enrollments.values()),
        now=now,
        scenario_key=scenario_key,
    )
    create_demo_readiness(
        enrollments=enrollments,
        manager=manager,
        now=now,
    )
    create_demo_course_exams(
        enrollments=enrollments,
        manager=manager,
        now=now,
    )
    # L26-DOC-07: the certificate and its printout only exist once a manager has
    # signed one, so a demo without an issued certificate leaves both screens
    # empty. This goes through the statutory gate rather than around it, if the
    # demo student stopped meeting the conditions, the seed would stop issuing
    # it, which is the correct thing to notice.
    _issue_demo_completion_certificate(enrollments.get("passed_b"), manager)
    create_demo_availability(
        school=school,
        memberships=memberships,
        now=now,
        scenario_key=scenario_key,
    )

    create_demo_lessons(
        enrollments=enrollments,
        student_membership=memberships["student"],
        owner_membership=memberships["owner"],
        manager_membership=memberships["manager"],
        instructor_membership=memberships["instructor"],
        instructor_two_schools_membership=memberships["instructor_two_schools"],
        now=now,
    )
    create_demo_background_operations(
        school=school,
        offer=offers["b"],
        now=now,
        scenario_key=scenario_key,
    )
    # Branch layout last: every branch-scoped resource already exists, so the
    # post-pass can place staff, vehicles, enrollments and lessons in one go.
    assign_demo_branch_scope(school=school, branches=create_demo_branches(school=school))
    create_demo_single_branch_school(school=secondary_school)
    create_demo_notifications(
        student=student,
        enrolled=enrolled,
        paperwork=paperwork,
        passed=passed,
        manager=manager,
        instructor=instructor,
        support=support,
        candidate=candidate,
        school=school,
        now=now,
        scenario_key=scenario_key,
    )
    register_notifications_created_since(
        scenario_key=scenario_key,
        since_id=notification_watermark,
    )


def create_demo_instructor_assignments(*, enrollments, memberships, changed_by):
    assignments = {
        "student_b": (
            memberships["instructor"],
            "Kontynuacja kursu u instruktora prowadzącego jazdy kat. B.",
        ),
        "student_a": (
            memberships["manager"],
            "Historyczny kurs motocyklowy prowadzony przez kadrę zarządzającą.",
        ),
        "enrolled_b": (
            memberships["instructor_two_schools"],
            "Przypisanie po zapisie, pierwsza jazda czeka na termin.",
        ),
        "paperwork_b": (
            memberships["manager"],
            (
                "Kursantka ma instruktora, ale biuro musi zaplanować pierwszą "
                "jazdę po domknięciu formalności."
            ),
        ),
        "exam_ready_b": (
            memberships["manager"],
            "Kursant gotowy do egzaminu, opieka koordynatora szkolenia.",
        ),
        "failed_exam_b": (
            memberships["instructor"],
            "Jazdy po niezdanym egzaminie zaplanowane u stałego instruktora.",
        ),
        "passed_b": (
            memberships["owner"],
            "Zamknięty kurs pozostaje w historii przypisań szkoły.",
        ),
    }

    for enrollment_key, (instructor, note) in assignments.items():
        enrollment = enrollments[enrollment_key]
        # A re-seed reaches this with `passed_b`/`student_a` already closed
        # from the previous run (`close_demo_enrollments`); the assignment
        # they already carry is exactly the snapshot the closed register
        # entry is supposed to keep, so QA-WEB-077's guard rightly refuses a
        # repeat here, and there is nothing left to update.
        if enrollment.closed_at is not None:
            continue
        assign_course_instructor(
            enrollment,
            instructor=instructor,
            note=note,
            changed_by=changed_by,
        )


def create_demo_instructor_assignment_proposals(
    *,
    enrollments,
    memberships,
    changed_by,
    now,
    scenario_key,
):
    enrollment = enrollments["paperwork_b"]
    proposed_instructor = memberships["instructor_two_schools"]
    message = (
        "Preferowany instruktor nie ma wolnych terminów w najbliższych dniach. "
        "Łukasz może rozpocząć jazdy szybciej i prowadzi kategorię B."
    )
    proposal = InstructorAssignmentProposal.objects.filter(enrollment=enrollment).first()
    if proposal is None:
        proposal = create_instructor_assignment_proposal(
            enrollment,
            proposed_instructor=proposed_instructor,
            reason="NO_AVAILABILITY",
            message=message,
            expires_at=now + timedelta(days=5),
            created_by=changed_by,
        )
        register(scenario_key, proposal)
        return

    proposal.school = enrollment.school
    proposal.proposed_instructor = proposed_instructor
    proposal.previous_preferred_instructor = enrollment.preferred_instructor
    proposal.previous_assigned_instructor = enrollment.assigned_instructor
    proposal.created_by = changed_by
    proposal.status = "PENDING"
    proposal.reason = "NO_AVAILABILITY"
    proposal.message = message
    proposal.response_note = ""
    proposal.expires_at = now + timedelta(days=5)
    proposal.responded_at = None
    proposal.save(
        update_fields=[
            "school",
            "proposed_instructor",
            "previous_preferred_instructor",
            "previous_assigned_instructor",
            "created_by",
            "status",
            "reason",
            "message",
            "response_note",
            "expires_at",
            "responded_at",
            "updated_at",
        ]
    )
    register(scenario_key, proposal)


# Limited-role and empty-state staff personas (L26-DATA-05, SEED-012): a
# documents-view-only clerk, an offer/pricing-only clerk, and a freshly added
# instructor with no lessons yet. Each is a stable persona demonstrating a
# narrowly scoped membership; none carries a full management permission set.
LIMITED_ROLE_STAFF = (
    {
        "email": DOCS_CLERK_USER_EMAIL,
        "first_name": "Nina",
        "last_name": "Dokumenty",
        "birth_date": date(1993, 2, 10),
        "phone": "+48 501 610 620",
        "position": "Pracownik biura (podgląd dokumentów)",
        "categories": [],
        "instructor_record_number": "",
        "permissions": {
            **EMPTY_WORK_PERMISSIONS,
            "canViewStudents": True,
            "canViewDocuments": True,
            "canViewLessonDocumentation": True,
        },
    },
    {
        "email": PRICING_CLERK_USER_EMAIL,
        "first_name": "Robert",
        "last_name": "Cennik",
        "birth_date": date(1987, 9, 22),
        "phone": "+48 501 630 640",
        "position": "Pracownik biura (oferta i cennik)",
        "categories": [],
        "instructor_record_number": "",
        "permissions": {
            **EMPTY_WORK_PERMISSIONS,
            "canViewPricing": True,
            "canManagePricing": True,
            "canManageCourseCatalog": True,
        },
    },
    {
        "email": IDLE_INSTRUCTOR_USER_EMAIL,
        "first_name": "Grzegorz",
        "last_name": "Nowy",
        "birth_date": date(1991, 6, 5),
        "phone": "+48 501 650 660",
        "position": "Instruktor (nowy, bez lekcji)",
        "categories": ["B"],
        "instructor_record_number": "EWI-DR-0103",
        "permissions": INSTRUCTOR_WORK_PERMISSIONS,
    },
)


def create_demo_limited_role_staff(*, school, scenario_key):
    """Stable limited-role / empty-state staff personas for the demo school.

    Self-contained: creates its own persona accounts (idempotent; reset via the
    shared DEMO_EMAILS teardown) and a narrowly scoped membership each, then
    registers every membership under the school scenario so
    `--reset-demo-school-data` removes them. The instructor persona intentionally
    gets no lessons -- it is the "instructor with no lessons yet" empty state.
    """
    user_model = get_user_model()
    for spec in LIMITED_ROLE_STAFF:
        user = user_model.objects.filter(email=spec["email"]).first()
        if user is None:
            user = create_demo_user(
                email=spec["email"],
                first_name=spec["first_name"],
                last_name=spec["last_name"],
                birth_date=spec["birth_date"],
                phone=spec["phone"],
            )
        membership, _ = SchoolStaffMembership.objects.update_or_create(
            user=user,
            school=school,
            defaults={
                "position": spec["position"],
                "instructor_record_number": spec["instructor_record_number"],
                "categories": spec["categories"],
                "permissions": spec["permissions"],
                "preferred_lesson_duration_minutes": 90,
                "next_lesson_at": None,
                "status": SchoolStaffMembershipStatus.ACTIVE,
            },
        )
        register(scenario_key, membership)


def create_demo_staff_memberships(
    *,
    student,
    owner,
    manager,
    instructor,
    instructor_two_schools,
    support,
    school,
    secondary_school,
    now,
):
    office_permissions = {
        **EMPTY_WORK_PERMISSIONS,
        "canViewLessons": True,
        "canViewLessonDocumentation": True,
        "canViewStudents": True,
        "canViewExams": True,
        "canViewDocuments": True,
        "canManageDocuments": True,
        "canViewStaff": True,
        "canViewPricing": True,
        "canViewVehicles": True,
        "canViewSchoolSettings": True,
    }

    memberships = {}
    memberships["student"], _ = SchoolStaffMembership.objects.update_or_create(
        user=student,
        school=school,
        defaults={
            "position": "Manager szkoły",
            "instructor_record_number": "EWI-DR-0001",
            "categories": ["A", "B", "B+E"],
            "permissions": MANAGER_WORK_PERMISSIONS,
            "preferred_lesson_duration_minutes": 90,
            "next_lesson_at": demo_datetime_at(now, days_offset=0, hour=17),
            "status": SchoolStaffMembershipStatus.ACTIVE,
        },
    )
    memberships["owner"], _ = SchoolStaffMembership.objects.update_or_create(
        user=owner,
        school=school,
        defaults={
            "position": "Właścicielka szkoły",
            "instructor_record_number": "EWI-DR-0002",
            "categories": ["A", "B", "B+E"],
            "permissions": MANAGER_WORK_PERMISSIONS,
            "preferred_lesson_duration_minutes": 120,
            "next_lesson_at": demo_datetime_at(now, days_offset=1, hour=10),
            "status": SchoolStaffMembershipStatus.ACTIVE,
        },
    )
    memberships["manager"], _ = SchoolStaffMembership.objects.update_or_create(
        user=manager,
        school=school,
        defaults={
            "position": "Kierownik szkoły",
            "instructor_record_number": "EWI-DR-0003",
            "categories": ["A", "B", "B+E"],
            "permissions": MANAGER_WORK_PERMISSIONS,
            "preferred_lesson_duration_minutes": 60,
            "next_lesson_at": demo_datetime_at(now, days_offset=2, hour=13, minute=30),
            "status": SchoolStaffMembershipStatus.ACTIVE,
        },
    )
    memberships["instructor"], _ = SchoolStaffMembership.objects.update_or_create(
        user=instructor,
        school=school,
        defaults={
            "position": "Instruktor",
            "instructor_record_number": "EWI-DR-0101",
            "categories": ["B"],
            "permissions": INSTRUCTOR_WORK_PERMISSIONS,
            "preferred_lesson_duration_minutes": 90,
            "next_lesson_at": demo_datetime_at(now, days_offset=1, hour=15),
            "status": SchoolStaffMembershipStatus.ACTIVE,
        },
    )
    memberships["instructor_two_schools"], _ = SchoolStaffMembership.objects.update_or_create(
        user=instructor_two_schools,
        school=school,
        defaults={
            "position": "Instruktor kat. B i jazdy doszkalające",
            "instructor_record_number": "EWI-DR-0102",
            "categories": ["B"],
            "permissions": INSTRUCTOR_WORK_PERMISSIONS,
            "preferred_lesson_duration_minutes": 120,
            "next_lesson_at": demo_datetime_at(now, days_offset=1, hour=16, minute=30),
            "status": SchoolStaffMembershipStatus.ACTIVE,
        },
    )
    memberships["instructor_two_schools_bulwar"], _ = (
        SchoolStaffMembership.objects.update_or_create(
            user=instructor_two_schools,
            school=secondary_school,
            defaults={
                "position": "Instruktor współpracujący",
                "instructor_record_number": "EWI-PD-0201",
                "categories": ["B"],
                "permissions": INSTRUCTOR_WORK_PERMISSIONS,
                "preferred_lesson_duration_minutes": 60,
                "next_lesson_at": demo_datetime_at(now, days_offset=3, hour=17),
                "status": SchoolStaffMembershipStatus.ACTIVE,
            },
        )
    )
    memberships["support"], _ = SchoolStaffMembership.objects.update_or_create(
        user=support,
        school=school,
        defaults={
            "position": "Biuro obsługi kursanta",
            "instructor_record_number": "",
            "categories": [],
            "permissions": office_permissions,
            "preferred_lesson_duration_minutes": 90,
            "next_lesson_at": None,
            "status": SchoolStaffMembershipStatus.ACTIVE,
        },
    )
    return memberships


def create_demo_join_requests(*, candidate, passed, school, scenario_key):
    for user in (candidate, passed):
        join_request, _ = SchoolStaffJoinRequest.objects.update_or_create(
            user=user,
            school=school,
            status=SchoolStaffJoinRequestStatus.PENDING,
            defaults={
                "reviewed_by": None,
                "responded_at": None,
            },
        )
        register(scenario_key, join_request)


def _issue_demo_completion_certificate(enrollment, manager):
    from rest_framework.exceptions import ValidationError as DRFValidationError

    from apps.schools.services.completion_certificates import (
        issue_training_completion_certificate,
    )

    if enrollment is None or manager is None:
        return
    try:
        issue_training_completion_certificate(enrollment, issued_by=manager)
    except DRFValidationError:
        # The gate refused; the refusal record is itself demo-worthy.
        pass
