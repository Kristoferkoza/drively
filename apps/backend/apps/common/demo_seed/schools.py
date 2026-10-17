import contextlib
from datetime import timedelta

from django.core.management.base import CommandError

from apps.schools.models import (
    DrivingSchool,
    InstructorAssignmentProposal,
    SchoolCourseOffer,
    SchoolStaffDataScope,
    SchoolStaffJoinRequest,
    SchoolStaffJoinRequestStatus,
    SchoolStaffMembership,
    SchoolStaffMembershipStatus,
)
from apps.schools.permissions import (
    INSTRUCTOR_WORK_PERMISSIONS,
    MANAGER_WORK_PERMISSIONS,
    OFFICE_WORK_PERMISSIONS,
)
from apps.schools.services.documents import ensure_school_course_documents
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
from .chat import create_demo_chat_messages
from .documents import accept_background_formalities, create_demo_readiness
from .enrollments import close_demo_enrollments, create_demo_enrollments
from .exams import create_demo_course_exams
from .fresh_school import create_demo_fresh_school
from .lessons import create_demo_lessons
from .notifications import (
    create_demo_notifications,
    latest_notification_id,
    register_notifications_created_since,
)
from .payments import create_demo_payments
from .presentation import DEFAULT_PRESENTATION_PROFILE
from .registry import register
from .staff_personas import create_demo_staff_persona
from .theory_sessions import create_demo_theory_sessions
from .time_helpers import demo_datetime_at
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


def get_demo_course_offers(
    *,
    school: DrivingSchool,
    categories: dict[str, str],
) -> dict[str, SchoolCourseOffer]:
    """The two offers the scenario runs on, named by the school's own categories.

    The primary is the course the learners are taking now and the secondary the closed one, and a school selling a single category names it twice.
    """
    return {
        "a": get_demo_course_offer(school=school, category=categories["secondary"]),
        "b": get_demo_course_offer(school=school, category=categories["primary"]),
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
    profile: dict = DEFAULT_PRESENTATION_PROFILE,
):
    delete_deprecated_demo_schools()

    school = get_demo_managed_school(slug=demo_school_slug)
    secondary_school = get_demo_secondary_school()
    offers = get_demo_course_offers(
        school=school,
        categories=profile["scenario_categories"],
    )
    scenario_key = f"demo:school:{demo_school_slug}"
    # A live demo gets what the default seed leaves rough; the default seed keeps
    # its shape, which the tests and the browser suite read.
    presentation = profile is not DEFAULT_PRESENTATION_PROFILE
    notification_watermark = latest_notification_id()
    create_demo_vehicle_operations(
        school=school,
        now=now,
        plate_prefix=profile["school"]["plate_prefix"],
        operations=profile["vehicle_operations"],
    )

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
        staff=profile["staff"],
        presentation=presentation,
    )
    for membership in memberships.values():
        register(scenario_key, membership)

    create_demo_limited_role_staff(
        school=school,
        scenario_key=scenario_key,
        specs=profile["staff"]["limited_roles"],
    )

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
    create_demo_theory_sessions(
        school=school,
        branch=None,
        instructor=memberships["instructor"],
        created_by=manager,
        now=now,
        scenario_key=scenario_key,
        presentation=presentation,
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
        presentation=presentation,
    )
    create_demo_readiness(
        enrollments=enrollments,
        manager=manager,
        now=now,
        presentation=presentation,
    )
    # Exam offsets are whole days plus one to five hours, so counting them from
    # 13:00 keeps every exam between 8:00 and 18:00 whatever hour the seed ran.
    create_demo_course_exams(
        enrollments=enrollments,
        manager=manager,
        examiner=memberships["manager"],
        now=demo_datetime_at(now, days_offset=0, hour=13) if presentation else now,
    )
    # Both screens stay empty until a manager signs a certificate, and this goes
    # through the statutory gate rather than around it: a demo student who
    # stopped meeting the conditions stops getting one, which is worth noticing.
    _issue_demo_completion_certificate(enrollments.get("passed_b"), manager)
    _grant_demo_school_theory_access(
        enrollment=enrollments["student_b"],
        school=school,
        granted_by=manager,
        now=now,
    )
    create_demo_availability(
        school=school,
        memberships=memberships,
        now=now,
        scenario_key=scenario_key,
        presentation=presentation,
    )

    create_demo_lessons(
        enrollments=enrollments,
        # A presentation's learner holds no school role, so the owner teaches those lessons.
        student_membership=memberships.get("student", memberships["owner"]),
        owner_membership=memberships["owner"],
        manager_membership=memberships["manager"],
        instructor_membership=memberships["instructor"],
        instructor_two_schools_membership=memberships["instructor_two_schools"],
        now=now,
        presentation=presentation,
    )
    create_demo_chat_messages(
        enrollment=enrollments["student_b"],
        instructor=memberships["instructor"],
        now=now,
    )
    create_demo_background_operations(
        school=school,
        offer=offers["b"],
        now=now,
        scenario_key=scenario_key,
        plate_prefix=profile["school"]["plate_prefix"],
        presentation=presentation,
    )
    # The seed creates courses through `update_or_create` rather than either
    # service, and the documents list no longer backfills on read, so the
    # background learners get their placeholders here once.
    ensure_school_course_documents(school)
    if presentation:
        accept_background_formalities(school=school, verified_by=manager, now=now)
    # Branch layout last: every branch-scoped resource already exists, so the
    # post-pass can place staff, vehicles, enrollments and lessons in one go.
    assign_demo_branch_scope(
        school=school,
        branches=create_demo_branches(school=school, specs=profile["branches"]),
    )
    create_demo_single_branch_school(school=secondary_school)
    create_demo_fresh_school(scenario_key=scenario_key)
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
        enrollments=enrollments,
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
            "Zamknięty wcześniejszy kurs prowadzony przez kadrę zarządzającą.",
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
        # A re-seed reaches this with those courses already closed, and the
        # assignment they carry is the snapshot the register entry keeps, so the
        # guard rightly refuses and there is nothing to update.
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


def create_demo_limited_role_staff(*, school, scenario_key, specs):
    """The limited-role and empty-state staff personas the profile names.

    Self-contained and idempotent, every membership registered so a reset removes it, and the instructor persona gets no lessons on purpose: it is the empty state.
    """
    for spec in specs:
        create_demo_staff_persona(school=school, scenario_key=scenario_key, spec=spec)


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
    staff,
    presentation=False,
):
    record_numbers = staff["record_numbers"]
    management_categories = staff["management_categories"]
    instructor_categories = staff["instructor_categories"]

    memberships = {}
    # The default seed's learner also runs the school, a case the tests read; a school
    # watching a demo reads a learner who manages it as a mistake.
    if not presentation:
        memberships["student"], _ = SchoolStaffMembership.objects.update_or_create(
            user=student,
            school=school,
            defaults={
                "instructor_record_number": record_numbers["student"],
                "categories": management_categories,
                "permissions": MANAGER_WORK_PERMISSIONS,
                "data_scope": SchoolStaffDataScope.SCHOOL,
                "preferred_lesson_duration_minutes": 90,
                "next_lesson_at": demo_datetime_at(now, days_offset=0, hour=17),
                "status": SchoolStaffMembershipStatus.ACTIVE,
            },
        )
    memberships["owner"], _ = SchoolStaffMembership.objects.update_or_create(
        user=owner,
        school=school,
        defaults={
            "instructor_record_number": record_numbers["owner"],
            "categories": management_categories,
            "permissions": MANAGER_WORK_PERMISSIONS,
            "data_scope": SchoolStaffDataScope.SCHOOL,
            "preferred_lesson_duration_minutes": 120,
            "next_lesson_at": demo_datetime_at(now, days_offset=1, hour=10),
            "status": SchoolStaffMembershipStatus.ACTIVE,
        },
    )
    memberships["manager"], _ = SchoolStaffMembership.objects.update_or_create(
        user=manager,
        school=school,
        defaults={
            "instructor_record_number": record_numbers["manager"],
            "categories": management_categories,
            "permissions": MANAGER_WORK_PERMISSIONS,
            "data_scope": SchoolStaffDataScope.SCHOOL,
            "preferred_lesson_duration_minutes": 60,
            "next_lesson_at": demo_datetime_at(now, days_offset=2, hour=13, minute=30),
            "status": SchoolStaffMembershipStatus.ACTIVE,
        },
    )
    memberships["instructor"], _ = SchoolStaffMembership.objects.update_or_create(
        user=instructor,
        school=school,
        defaults={
            "instructor_record_number": record_numbers["instructor"],
            "categories": instructor_categories,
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
            "instructor_record_number": record_numbers["instructor_two_schools"],
            "categories": instructor_categories,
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
            "instructor_record_number": "",
            "categories": [],
            "permissions": OFFICE_WORK_PERMISSIONS,
            "data_scope": SchoolStaffDataScope.SCHOOL,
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
    # The gate may refuse; the refusal record is itself demo-worthy.
    with contextlib.suppress(DRFValidationError):
        issue_training_completion_certificate(enrollment, issued_by=manager)


def _grant_demo_school_theory_access(*, enrollment, school, granted_by, now):
    """Open theory for one learner the way a school does, not the way support does.

    The revoke button on the student card reads an entitlement whose grant source is the school and whose metadata carries its uuid, and nothing in the seed produced that shape, so the button had no state to appear in.
    """
    from apps.payments.constants import THEORY_ACCESS_ENTITLEMENT
    from apps.payments.entitlements import grant_school_entitlement

    if enrollment is None:
        return

    grant_school_entitlement(
        user=enrollment.user,
        code=THEORY_ACCESS_ENTITLEMENT,
        label="Dostęp do teorii otwarty przez szkołę",
        school_uuid=school.uuid,
        expires_at=now + timedelta(days=45),
        granted_by=granted_by,
        reason="Demo: szkoła otwiera kursantowi naukę teorii na czas kursu.",
        metadata={"demoSeed": True},
    )
