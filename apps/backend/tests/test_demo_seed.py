from datetime import date, time, timedelta
from io import StringIO

import pytest
from django.contrib.auth import get_user_model
from django.contrib.contenttypes.models import ContentType
from django.core.management import call_command
from django.core.management.base import CommandError
from django.db.models import F
from django.utils import timezone

from apps.common.brand import DEMO_EMAIL_DOMAIN
from apps.common.demo_seed.availability import (
    get_demo_slot_generator_showcase_start_date,
    get_demo_student_booking_slot_date,
)
from apps.common.demo_seed.background.constants import (
    BACKGROUND_ARCHIVED_COURSE_COUNT,
    BACKGROUND_ARCHIVED_EMAIL_PREFIX,
    BACKGROUND_FLEET,
    BACKGROUND_HEAVY_LOAD_INSTRUCTOR_INDEX,
    BACKGROUND_INSTRUCTOR_COUNT,
    BACKGROUND_LESSON_MINIMUM,
    BACKGROUND_LOW_AVAILABILITY_INSTRUCTOR_INDEX,
    BACKGROUND_STUDENT_COUNT,
)
from apps.common.demo_seed.constants import (
    ADMIN_USER_EMAIL,
    CANDIDATE_USER_EMAIL,
    DEMO_EMAILS,
    DEMO_PASSWORD,
    DEMO_USER_EMAIL,
    DEPRECATED_DEMO_EMAILS,
    DOCS_CLERK_USER_EMAIL,
    ENROLLED_USER_EMAIL,
    EXAM_READY_USER_EMAIL,
    FAILED_EXAM_USER_EMAIL,
    FRESH_OWNER_USER_EMAIL,
    IDLE_INSTRUCTOR_USER_EMAIL,
    INSTRUCTOR_TWO_SCHOOLS_USER_EMAIL,
    INSTRUCTOR_USER_EMAIL,
    MANAGER_USER_EMAIL,
    NEW_USER_EMAIL,
    OWNER_USER_EMAIL,
    PAPERWORK_USER_EMAIL,
    PASSED_USER_EMAIL,
    PAYMENTS_STAFF_USER_EMAIL,
    PRICING_CLERK_USER_EMAIL,
    RECONSENT_USER_EMAIL,
    SUPPORT_USER_EMAIL,
    THEORY_HEAVY_USER_EMAIL,
)
from apps.common.demo_seed.fresh_school import DEMO_FRESH_SCHOOL_SLUG
from apps.common.demo_seed.registry import (
    count_scenario,
    count_scenario_by_model,
    delete_scenario,
    iter_scenario_objects,
)
from apps.common.demo_seed.school_service_showcase import (
    create_demo_standalone_school_service_purchase,
)
from apps.common.demo_seed.schools import (
    DEMO_MANAGED_SCHOOL_SLUG,
    DEMO_SECONDARY_SCHOOL_NAME,
    create_demo_school_data,
)
from apps.common.demo_seed.staff_personas import (
    DOCS_CLERK_WORK_PERMISSIONS,
    PRICING_CLERK_WORK_PERMISSIONS,
)
from apps.common.demo_seed.theory import (
    THEORY_HEAVY_CORRECT_ANSWERS,
    THEORY_HEAVY_WRONG_ANSWERS,
    create_demo_theory_progress,
    pick_demo_questions,
)
from apps.common.demo_seed.users import (
    OUTDATED_PRIVACY_VERSION,
    create_demo_users,
    reset_demo_users,
)
from apps.common.models import DemoSeedRecord
from apps.common.panel_urls import student_course_url
from apps.payments.catalog_sync import sync_payment_catalog
from apps.payments.choices import (
    CheckoutSessionStatus,
    PaymentComplaintStatus,
    PaymentEntitlementGrantSource,
    PaymentOrderStatus,
    PaymentPayoutStatus,
    PaymentRefundStatus,
    PaymentTransactionStatus,
)
from apps.payments.constants import THEORY_ACCESS_ENTITLEMENT
from apps.payments.entitlements.theory import get_theory_access_status
from apps.payments.models import (
    PaymentCheckoutSession,
    PaymentComplaint,
    PaymentEntitlement,
    PaymentOrder,
    PaymentPayout,
    PaymentRefund,
    PaymentTransaction,
)
from apps.schools.models import (
    Branch,
    CourseChatMessage,
    CourseClosureReason,
    CourseDocument,
    CourseDocumentStatus,
    CourseEnrollment,
    CourseEnrollmentStatus,
    CourseExam,
    CourseExamKind,
    CourseExamStatus,
    CourseExamType,
    CourseInstructorAssignmentHistory,
    CoursePayment,
    CoursePaymentStatus,
    CourseRequirementStatus,
    DrivingHourBalance,
    DrivingLesson,
    DrivingLessonStatus,
    DrivingSchool,
    InstructorAssignmentProposal,
    InstructorAvailabilitySlot,
    InstructorBookableLessonSlot,
    LessonDocumentationAuditAction,
    LessonDocumentationAuditLog,
    LessonEntryAmendment,
    LessonOfficialEntry,
    LessonOfficialEntryStatus,
    LessonTeachingNote,
    LessonTeachingNoteVisibility,
    SchoolAnnouncement,
    SchoolCourseOffer,
    SchoolReview,
    SchoolServiceOrder,
    SchoolStaffDataScope,
    SchoolStaffJoinRequest,
    SchoolStaffMembership,
    SchoolStaffMembershipStatus,
    SchoolVehicle,
    SchoolVehicleStatus,
)
from apps.schools.modules import resolve_school_modules
from apps.schools.permission_key_sets import EXAM_MANAGE_PERMISSION_KEYS
from apps.schools.permissions import (
    OFFICE_WORK_PERMISSIONS,
    WORK_PERMISSION_PRESETS,
    has_any_school_permission,
)
from apps.schools.selectors.dashboard.finances import get_school_dashboard_finances
from apps.schools.selectors.dashboard.students import get_enrollments_without_first_lesson
from apps.schools.selectors.review_stats import get_public_review_stats
from apps.schools.services.document_bulk_export import MAX_COURSES_PER_DOWNLOAD
from apps.schools.services.lesson_practice_units import (
    calculate_practice_units_from_time_range,
    get_scheduled_course_practice_units,
)
from apps.schools.services.lesson_statuses import ACTIVE_LESSON_PROPOSAL_STATUSES
from apps.theory.constants import MAX_SCORE, PASS_SCORE
from apps.theory.models import ExamSession, TheoryPracticeAnswer
from apps.theory.services import get_theory_summary
from apps.users.legal import CURRENT_PRIVACY_VERSION, CURRENT_TERMS_VERSION
from apps.users.models import (
    UserNotification,
    UserNotificationDelivery,
    UserNotificationType,
)
from tests.helpers.api import authenticated_client
from tests.helpers.schools import (
    create_driving_lesson,
    create_enrollment,
    create_membership,
    create_vehicle,
    get_category,
)

pytestmark = pytest.mark.django_db

DEMO_MANAGED_SCHOOL_NAME = "AUTOWERA"
DEPRECATED_SCHOOL_NAMES = [
    "OSK AutoStart",
    "OSK AutoStart Warszawa",
    "Ośrodek Szkolenia Kierowców V-Max",
]
CURATED_STUDENT_EMAILS = [
    DEMO_USER_EMAIL,
    ENROLLED_USER_EMAIL,
    PAPERWORK_USER_EMAIL,
    EXAM_READY_USER_EMAIL,
    FAILED_EXAM_USER_EMAIL,
    PASSED_USER_EMAIL,
]
CURATED_STAFF_EMAILS = [
    DEMO_USER_EMAIL,
    OWNER_USER_EMAIL,
    MANAGER_USER_EMAIL,
    INSTRUCTOR_USER_EMAIL,
    INSTRUCTOR_TWO_SCHOOLS_USER_EMAIL,
    SUPPORT_USER_EMAIL,
]
# Registered curated roots outside notifications and the background layer:
# enrollments, memberships, payments, checkout sessions, payouts, slots and the fresh school.
CURATED_SCENARIO_ROOTS = 57


def create_user(email: str, first_name: str, last_name: str):
    return get_user_model().objects.create_user(
        email=email,
        password="StrongPass123!",
        terms_accepted_version=CURRENT_TERMS_VERSION,
        privacy_accepted_version=CURRENT_PRIVACY_VERSION,
        first_name=first_name,
        last_name=last_name,
        birth_date=date(1997, 1, 1),
        phone="+48 500 100 200",
    )


def create_users():
    return {
        "student": create_user(DEMO_USER_EMAIL, "Jan", "Testowy"),
        "enrolled": create_user(ENROLLED_USER_EMAIL, "Anna", "Zapisana"),
        "paperwork": create_user(PAPERWORK_USER_EMAIL, "Karolina", "Dokumenty"),
        "exam_ready": create_user(EXAM_READY_USER_EMAIL, "Michał", "Gotowy"),
        "failed_exam": create_user(FAILED_EXAM_USER_EMAIL, "Ewa", "Poprawka"),
        "passed": create_user(PASSED_USER_EMAIL, "Piotr", "Zdany"),
        "owner": create_user(OWNER_USER_EMAIL, "Marta", "Właścicielka"),
        "manager": create_user(MANAGER_USER_EMAIL, "Marta", "Manager"),
        "instructor": create_user(INSTRUCTOR_USER_EMAIL, "Adam", "Instruktor"),
        "instructor_two_schools": create_user(
            INSTRUCTOR_TWO_SCHOOLS_USER_EMAIL,
            "Łukasz",
            "Mobilny",
        ),
        "support": create_user(SUPPORT_USER_EMAIL, "Olga", "Biuro"),
        "candidate": create_user(CANDIDATE_USER_EMAIL, "Kamil", "Kandydat"),
    }


def seed_demo_schools(users, now):
    call_command("seed_school_course_offers", reset=True)
    create_demo_school_data_for(users, now)


def create_demo_school_data_for(users, now):
    create_demo_school_data(
        student=users["student"],
        enrolled=users["enrolled"],
        paperwork=users["paperwork"],
        exam_ready=users["exam_ready"],
        failed_exam=users["failed_exam"],
        passed=users["passed"],
        owner=users["owner"],
        manager=users["manager"],
        instructor=users["instructor"],
        instructor_two_schools=users["instructor_two_schools"],
        support=users["support"],
        candidate=users["candidate"],
        now=now,
    )


def get_managed_school():
    return DrivingSchool.objects.get(name=DEMO_MANAGED_SCHOOL_NAME)


def assert_deprecated_schools_are_absent():
    assert not DrivingSchool.objects.filter(name__in=DEPRECATED_SCHOOL_NAMES).exists()


def test_create_demo_users_builds_named_personas_on_drively_domain():
    legacy_user = create_user("student@drively.local", "Legacy", "Demo")
    users = create_demo_users()

    assert set(users) == {
        "new",
        "student",
        "theory_heavy",
        "enrolled",
        "paperwork",
        "exam_ready",
        "failed_exam",
        "passed",
        "owner",
        "manager",
        "instructor",
        "instructor_two_schools",
        "support",
        "payments_staff",
        "candidate",
        "reconsent",
    }
    demo_user_emails = set(DEMO_EMAILS) - {ADMIN_USER_EMAIL}

    assert get_user_model().objects.filter(email__in=demo_user_emails).count() == len(
        demo_user_emails
    )
    assert users["new"].email == NEW_USER_EMAIL
    assert users["new"].has_usable_password()
    assert users["new"].check_password(DEMO_PASSWORD)
    assert users["student"].email == DEMO_USER_EMAIL
    assert users["theory_heavy"].email == THEORY_HEAVY_USER_EMAIL
    assert users["payments_staff"].email == PAYMENTS_STAFF_USER_EMAIL
    assert users["payments_staff"].is_staff is True
    # The one account the consent gate has a question for: the privacy policy
    # accepted a version behind, the terms current, everybody else current.
    assert users["reconsent"].email == RECONSENT_USER_EMAIL
    assert users["reconsent"].privacy_accepted_version == OUTDATED_PRIVACY_VERSION
    assert users["reconsent"].privacy_accepted_version != CURRENT_PRIVACY_VERSION
    assert users["reconsent"].terms_accepted_version == CURRENT_TERMS_VERSION
    assert users["reconsent"].privacy_accepted_at < users["reconsent"].terms_accepted_at
    assert all(
        user.privacy_accepted_version == CURRENT_PRIVACY_VERSION
        for key, user in users.items()
        if key != "reconsent"
    )
    assert users["support"].is_staff is False
    assert all(user.email.endswith(f"@{DEMO_EMAIL_DOMAIN}") for user in users.values())

    assert get_user_model().objects.filter(pk=legacy_user.pk).exists()

    reset_demo_users()

    assert not get_user_model().objects.filter(email__in=DEMO_EMAILS).exists()
    assert (
        not get_user_model()
        .objects.filter(
            email__in=DEPRECATED_DEMO_EMAILS,
        )
        .exists()
    )


def test_demo_standalone_school_service_purchase_creates_cart_without_course():
    users = create_demo_users()
    call_command("seed_school_course_offers", reset=True)
    sync_payment_catalog()
    now = timezone.now()

    session = create_demo_standalone_school_service_purchase(
        user=users["new"],
        now=now,
    )

    assert session.source_type == "school_service"
    assert session.status == CheckoutSessionStatus.SUCCEEDED
    assert session.metadata["standaloneSchoolServiceSeed"] is True
    assert len(session.metadata["serviceItems"]) == 2
    assert not CourseEnrollment.objects.filter(user=users["new"]).exists()

    assert PaymentOrder.objects.filter(checkout_session=session).exists()
    assert session.order.lines.count() == 2
    assert (
        PaymentEntitlement.objects.filter(
            user=users["new"],
            checkout_session=session,
            code__startswith="school.service.",
        ).count()
        == 2
    )

    service_orders = SchoolServiceOrder.objects.filter(
        user=users["new"],
        checkout_session=session,
    )
    assert service_orders.count() == 2
    assert service_orders.filter(
        service__name="Jazda doszkalająca B",
        quantity=10,
        total_amount=1800,
    ).exists()
    assert service_orders.filter(
        service__name="Podstawienie auta na egzamin B automat",
        quantity=1,
        total_amount=350,
    ).exists()

    balance = DrivingHourBalance.objects.get(
        user=users["new"],
        service__name="Jazda doszkalająca B",
    )
    assert balance.purchased_units == 10
    assert balance.used_units == 0
    assert balance.available_units == 10


def test_seed_school_course_offers_reset_removes_demo_service_purchase_dependencies():
    users = create_demo_users()
    call_command("seed_school_course_offers", reset=True)
    sync_payment_catalog()
    now = timezone.now()

    session = create_demo_standalone_school_service_purchase(
        user=users["new"],
        now=now,
    )

    assert SchoolServiceOrder.objects.filter(checkout_session=session).count() == 2
    assert DrivingHourBalance.objects.filter(user=users["new"]).count() == 1

    call_command("seed_school_course_offers", reset=True)

    assert DrivingSchool.objects.filter(name=DEMO_MANAGED_SCHOOL_NAME).exists()
    assert not SchoolServiceOrder.objects.filter(checkout_session=session).exists()
    assert not DrivingHourBalance.objects.filter(user=users["new"]).exists()


def test_demo_school_data_assigns_student_to_one_real_school():
    users = create_users()
    now = timezone.now()

    seed_demo_schools(users, now)

    school = get_managed_school()
    assert_deprecated_schools_are_absent()

    student_memberships = SchoolStaffMembership.objects.filter(
        user=users["student"],
        status=SchoolStaffMembershipStatus.ACTIVE,
    )
    assert student_memberships.count() == 1
    student_membership = student_memberships.get()
    assert student_membership.school == school
    assert student_membership.data_scope == SchoolStaffDataScope.SCHOOL
    assert student_membership.permissions["canManageStaff"] is True
    assert student_membership.permissions["canManageFinances"] is True

    assert (
        SchoolStaffMembership.objects.filter(
            school=school,
            status=SchoolStaffMembershipStatus.ACTIVE,
            user__email__in=CURATED_STAFF_EMAILS,
        ).count()
        == 6
    )
    curated_enrollments = CourseEnrollment.objects.filter(
        school=school,
        user__email__in=CURATED_STUDENT_EMAILS,
    )
    assert curated_enrollments.count() == 7
    assert curated_enrollments.filter(status="ACTIVE").count() == 5
    assert curated_enrollments.filter(status="INACTIVE").count() == 2
    demo_enrollment_filter = {
        "enrollment__user__email__in": [
            DEMO_USER_EMAIL,
            ENROLLED_USER_EMAIL,
            PAPERWORK_USER_EMAIL,
            EXAM_READY_USER_EMAIL,
            FAILED_EXAM_USER_EMAIL,
            PASSED_USER_EMAIL,
        ],
    }

    assert (
        CoursePayment.objects.filter(
            enrollment__school=school,
            enrollment__user__email__in=CURATED_STUDENT_EMAILS,
        ).count()
        == 7
    )
    assert CourseInstructorAssignmentHistory.objects.filter(school=school).count() == 8
    assert CourseEnrollment.objects.filter(
        user=users["paperwork"],
        assigned_instructor__isnull=False,
        last_lesson_at__isnull=True,
        next_lesson_at__isnull=True,
    ).exists()
    assert InstructorAssignmentProposal.objects.filter(school=school, status="PENDING").count() == 1
    assert (
        CourseDocument.objects.filter(
            enrollment__school=school,
            **demo_enrollment_filter,
        ).count()
        # Adults carry no guardian-consent row: the course never required one.
        == 19
    )
    assert (
        CourseExam.objects.filter(
            enrollment__school=school,
            **demo_enrollment_filter,
        ).count()
        == 18
    )
    assert SchoolAnnouncement.objects.filter(school=school).count() == 2
    assert (
        DrivingLesson.objects.filter(
            school=school,
            enrollment__user__email__in=CURATED_STUDENT_EMAILS,
        ).count()
        == 27
    )
    assert SchoolStaffJoinRequest.objects.filter(school=school).count() == 2
    assert (
        SchoolVehicle.objects.filter(
            school=school,
            status=SchoolVehicleStatus.SERVICE,
        ).count()
        == 1
    )
    assert (
        SchoolVehicle.objects.filter(
            school=school,
            status=SchoolVehicleStatus.RETIRED,
        ).count()
        == 1
    )

    two_school_memberships = SchoolStaffMembership.objects.filter(
        user=users["instructor_two_schools"],
        status=SchoolStaffMembershipStatus.ACTIVE,
    )
    assert two_school_memberships.count() == 2
    assert set(two_school_memberships.values_list("school__name", flat=True)) == {
        "AUTOWERA",
        "OSK Bulwar",
    }

    assert (
        InstructorAvailabilitySlot.objects.filter(
            school=school,
            instructor__isnull=True,
            weekday__isnull=False,
        ).count()
        >= 10
    )
    assert InstructorAvailabilitySlot.objects.filter(
        school=school,
        instructor__isnull=False,
    ).exists()

    assert get_public_review_stats(school) == (0.0, 0)
    assert school.pass_rate == 0


def test_demo_school_data_seeds_structured_lesson_documentation():
    users = create_users()
    now = timezone.now()

    seed_demo_schools(users, now)

    school = get_managed_school()
    completed_lessons = DrivingLesson.objects.filter(
        school=school,
        status=DrivingLessonStatus.COMPLETED,
    ).exclude(enrollment__user__email__startswith="bg-student-")

    assert completed_lessons.exists()
    assert LessonOfficialEntry.objects.filter(lesson__in=completed_lessons).count() == (
        completed_lessons.count()
    )
    assert LessonTeachingNote.objects.filter(lesson__in=completed_lessons).count() == (
        completed_lessons.count()
    )

    # Only a presentation signs off the graduate's cards; the default seed keeps them open.
    assert (
        LessonOfficialEntry.objects.filter(
            school=school,
            enrollment__user__email=PASSED_USER_EMAIL,
            status=LessonOfficialEntryStatus.COMPLETED,
        ).count()
        == 4
    )

    first_entry = LessonOfficialEntry.objects.filter(lesson__in=completed_lessons).first()
    assert first_entry.status == LessonOfficialEntryStatus.COMPLETED
    assert first_entry.student_name_snapshot
    assert first_entry.category_snapshot
    assert first_entry.instructor_record_number_snapshot

    first_note = LessonTeachingNote.objects.filter(lesson__in=completed_lessons).first()
    assert first_note.visibility == LessonTeachingNoteVisibility.STAFF_ONLY

    assert LessonOfficialEntry.objects.filter(
        lesson__in=completed_lessons,
        kilometers__isnull=False,
    ).exists()
    assert LessonOfficialEntry.objects.filter(
        lesson__in=completed_lessons,
        instructor_signed_at__isnull=False,
        student_signed_at__isnull=True,
    ).exists()
    assert LessonOfficialEntry.objects.filter(
        lesson__in=completed_lessons,
        status=LessonOfficialEntryStatus.LOCKED,
        locked_at__isnull=False,
    ).exists()
    assert LessonTeachingNote.objects.filter(
        lesson__in=completed_lessons,
        tasks_performed__gt="",
        progress_rating__isnull=False,
    ).exists()
    assert LessonDocumentationAuditLog.objects.filter(
        lesson__in=completed_lessons,
        metadata__source="demo_seed",
    ).exists()
    assert LessonEntryAmendment.objects.filter(
        lesson__in=completed_lessons,
        status="PENDING",
    ).exists()
    assert LessonEntryAmendment.objects.filter(
        lesson__in=completed_lessons,
        status="APPROVED",
        resolved_at__isnull=False,
    ).exists()
    assert LessonDocumentationAuditLog.objects.filter(
        lesson__in=completed_lessons,
        action=LessonDocumentationAuditAction.AMENDMENT_APPROVED,
    ).exists()
    assert LessonDocumentationAuditLog.objects.filter(
        lesson__in=completed_lessons,
        action=LessonDocumentationAuditAction.OFFICIAL_ENTRY_EXPORTED,
        metadata__format="print_payload",
    ).exists()


def test_demo_school_data_seeds_lesson_proposal_and_bookable_slot():
    users = create_users()
    now = timezone.now()

    seed_demo_schools(users, now)

    school = get_managed_school()
    enrollment = CourseEnrollment.objects.get(
        school=school,
        user=users["student"],
        category="B",
    )
    proposal = DrivingLesson.objects.get(
        enrollment=enrollment,
        status=DrivingLessonStatus.PROPOSED,
    )

    assert proposal.starts_at > now + timedelta(hours=24)
    assert proposal.instructor.user == users["instructor_two_schools"]
    proposal_notification = UserNotification.objects.get(
        user=users["student"],
        type=UserNotificationType.LESSON_PROPOSED,
        title="Nowa propozycja terminu jazdy",
        read_at__isnull=True,
    )
    # "Odpowiedz na propozycję" opens the course the decision belongs to, built the way
    # the product builds it, not the list of every course.
    assert proposal_notification.action_url == student_course_url(enrollment)

    booking_date = get_demo_student_booking_slot_date(now)
    bookable_slot = InstructorBookableLessonSlot.objects.get(
        school=school,
        instructor=enrollment.assigned_instructor,
        date=booking_date,
        starts_at=time(8, 0),
        ends_at=time(9, 30),
    )

    client = authenticated_client(users["student"])

    response = client.get(
        f"/api/v1/schools/my-courses/{enrollment.uuid}/lessons/available-slots/",
        {
            "dateFrom": booking_date.isoformat(),
            "dateTo": booking_date.isoformat(),
            "durationMinutes": 90,
            "stepMinutes": 30,
        },
    )

    assert response.status_code == 200
    [day] = response.data["days"]
    assert day["date"] == booking_date.isoformat()
    assert any(
        slot["bookableSlotUuid"] == str(bookable_slot.uuid)
        and slot["startTime"] == "08:00"
        and slot["endTime"] == "09:30"
        for slot in day["slots"]
    )


def test_guaranteed_booking_slot_survives_utc_evening_seed():
    # The bookable slot is anchored to a local date and so must its availability exceptions be;
    # seeding at 22:30 UTC forces the window where the UTC and local dates differ.
    users = create_users()
    now = timezone.now().replace(hour=22, minute=30, second=0, microsecond=0)
    assert timezone.localdate(now) != now.date(), "fixture must straddle UTC/local midnight"

    seed_demo_schools(users, now)

    school = get_managed_school()
    enrollment = CourseEnrollment.objects.get(
        school=school,
        user=users["student"],
        category="B",
    )
    booking_date = get_demo_student_booking_slot_date(now)
    bookable_slot = InstructorBookableLessonSlot.objects.get(
        school=school,
        instructor=enrollment.assigned_instructor,
        date=booking_date,
        starts_at=time(8, 0),
        ends_at=time(9, 30),
    )

    client = authenticated_client(users["student"])
    response = client.get(
        f"/api/v1/schools/my-courses/{enrollment.uuid}/lessons/available-slots/",
        {
            "dateFrom": booking_date.isoformat(),
            "dateTo": booking_date.isoformat(),
            "durationMinutes": 90,
            "stepMinutes": 30,
        },
    )

    assert response.status_code == 200
    [day] = response.data["days"]
    assert any(
        slot["bookableSlotUuid"] == str(bookable_slot.uuid) for slot in day["slots"]
    ), "booking slot must stay reservable even when seeded during the UTC evening window"


def test_demo_school_data_seeds_slot_generator_showcase():
    users = create_users()
    now = timezone.now()

    seed_demo_schools(users, now)

    school = get_managed_school()
    generator_start = get_demo_slot_generator_showcase_start_date(now)
    instructor = SchoolStaffMembership.objects.get(
        school=school,
        user=users["instructor"],
    )
    manager = SchoolStaffMembership.objects.get(
        school=school,
        user=users["manager"],
    )
    mobile_instructor = SchoolStaffMembership.objects.get(
        school=school,
        user=users["instructor_two_schools"],
    )

    assert instructor.preferred_lesson_duration_minutes == 90
    assert manager.preferred_lesson_duration_minutes == 60
    assert mobile_instructor.preferred_lesson_duration_minutes == 120

    for membership, day, starts_at, ends_at in (
        (instructor, generator_start, time(7, 0), time(11, 30)),
        (manager, generator_start + timedelta(days=1), time(8, 0), time(12, 0)),
        (mobile_instructor, generator_start + timedelta(days=2), time(14, 0), time(20, 0)),
    ):
        assert InstructorAvailabilitySlot.objects.filter(
            school=school,
            instructor=membership,
            date=day,
            starts_at=starts_at,
            ends_at=ends_at,
            is_available=True,
        ).exists()
    assert (
        InstructorBookableLessonSlot.objects.filter(
            school=school,
            is_active=True,
        ).count()
        == 8
    )
    assert InstructorBookableLessonSlot.objects.filter(
        school=school,
        instructor=instructor,
        date=generator_start,
        starts_at=time(7, 0),
        ends_at=time(8, 30),
        note="Wolny termin do zastąpienia.",
    ).exists()
    assert InstructorBookableLessonSlot.objects.filter(
        school=school,
        instructor=manager,
        date=generator_start + timedelta(days=1),
        starts_at=time(10, 0),
        ends_at=time(11, 0),
    ).exists()
    assert InstructorBookableLessonSlot.objects.filter(
        school=school,
        instructor=mobile_instructor,
        date=generator_start + timedelta(days=2),
        starts_at=time(14, 0),
        ends_at=time(16, 0),
    ).exists()


def test_demo_school_data_uses_standard_lesson_times():
    users = create_users()
    now = timezone.now()

    seed_demo_schools(users, now)

    school = get_managed_school()
    lessons = DrivingLesson.objects.filter(school=school)

    assert lessons.filter(enrollment__user__email__in=CURATED_STUDENT_EMAILS).count() == 27
    for lesson in lessons:
        local_start = timezone.localtime(lesson.starts_at)
        local_end = timezone.localtime(lesson.ends_at)

        assert local_start.minute in {0, 30}
        assert local_end.minute in {0, 30}
        assert 8 <= local_start.hour <= 18


def test_demo_school_data_records_practice_units_from_lesson_duration():
    # The hours balance sums the units stored on lessons and prints them as
    # "godz.", so a 90-minute lesson stored as 2 units made the balance
    # disagree with the lessons listed under it.
    users = create_users()
    seed_demo_schools(users, timezone.now())

    lessons = DrivingLesson.objects.filter(school=get_managed_school())
    assert lessons.exists()
    for lesson in lessons:
        assert lesson.practice_units == calculate_practice_units_from_time_range(
            lesson.starts_at, lesson.ends_at
        )

    enrollment = CourseEnrollment.objects.get(school=get_managed_school(), user=users["exam_ready"])
    scheduled = enrollment.driving_lessons.filter(status__in=ACTIVE_LESSON_PROPOSAL_STATUSES)
    scheduled_hours = sum(
        (lesson.ends_at - lesson.starts_at).total_seconds() / 3600 for lesson in scheduled
    )
    assert float(get_scheduled_course_practice_units(enrollment)) == scheduled_hours


def test_demo_school_data_covers_course_lifecycle_personas():
    users = create_users()
    now = timezone.now()

    seed_demo_schools(users, now)

    school = get_managed_school()
    enrollments_by_email = {
        enrollment.user.email: enrollment
        for enrollment in CourseEnrollment.objects.select_related(
            "user",
            "course_variant",
        ).filter(school=school)
    }

    assert ENROLLED_USER_EMAIL in enrollments_by_email
    assert PAPERWORK_USER_EMAIL in enrollments_by_email
    assert EXAM_READY_USER_EMAIL in enrollments_by_email
    assert FAILED_EXAM_USER_EMAIL in enrollments_by_email
    assert PASSED_USER_EMAIL in enrollments_by_email

    enrolled = enrollments_by_email[ENROLLED_USER_EMAIL]
    assert enrolled.practice_done == 0
    assert enrolled.next_lesson_at is not None
    assert enrolled.payment.status == "FAILED"

    paperwork = enrollments_by_email[PAPERWORK_USER_EMAIL]
    assert paperwork.course_variant.name == "Kurs B automat"
    assert paperwork.next_lesson_at is None
    # The inbox spec expects the "Kurs bez pierwszej jazdy" row, and this
    # persona is that row: an instructor assigned, one cancelled lesson and
    # nothing completed or scheduled, so the seed has to keep it that way.
    owner = SchoolStaffMembership.objects.get(school=school, user__email=OWNER_USER_EMAIL)
    assert paperwork in get_enrollments_without_first_lesson(owner)

    exam_ready = enrollments_by_email[EXAM_READY_USER_EMAIL]
    assert exam_ready.theory_done == exam_ready.theory_required
    assert exam_ready.practice_done == exam_ready.practice_required
    assert exam_ready.requirement_status.internal_practical_exam_passed is True
    assert exam_ready.next_lesson_at is not None

    failed_exam = enrollments_by_email[FAILED_EXAM_USER_EMAIL]
    assert failed_exam.status == "ACTIVE"
    assert failed_exam.practice_done < failed_exam.practice_required
    assert failed_exam.selected_service_addons == []
    assert failed_exam.requirement_status.theory_passed_in_word is True

    passed = enrollments_by_email[PASSED_USER_EMAIL]
    assert passed.status == "INACTIVE"
    assert passed.next_lesson_at is None
    assert passed.requirement_status.theory_passed_in_word is True

    # The seed creates each course's requirement status and placeholder documents,
    # one per course, so a duplicate or a missed course fails.
    assert CourseRequirementStatus.objects.filter(enrollment__school=school).count() == (
        CourseEnrollment.objects.filter(school=school).count()
    )
    assert CourseRequirementStatus.objects.filter(enrollment__school=school).count() >= 7


def test_demo_school_data_seeds_course_payment_scenarios():
    users = create_users()
    now = timezone.now()

    seed_demo_schools(users, now)

    school = get_managed_school()
    enrollment_uuids = set(
        CourseEnrollment.objects.filter(school=school).values_list("uuid", flat=True)
    )
    course_offer_uuids = set(
        CourseEnrollment.objects.filter(school=school).values_list(
            "course_offer__uuid",
            flat=True,
        )
    )
    sessions = PaymentCheckoutSession.objects.filter(
        metadata__coursePaymentSeed=True,
    )

    assert sessions.count() == 9
    assert sessions.filter(status=CheckoutSessionStatus.SUCCEEDED).count() == 6
    assert sessions.filter(status=CheckoutSessionStatus.FAILED).count() == 1
    assert sessions.filter(status=CheckoutSessionStatus.PENDING).count() == 1
    assert sessions.filter(status=CheckoutSessionStatus.REQUIRES_ACTION).count() == 1
    assert (
        PaymentOrder.objects.filter(
            checkout_session__metadata__coursePaymentSeed=True,
        ).count()
        == 9
    )
    assert (
        PaymentTransaction.objects.filter(
            checkout_session__metadata__coursePaymentSeed=True,
            status=PaymentTransactionStatus.SUCCEEDED,
        ).count()
        == 6
    )
    assert (
        PaymentTransaction.objects.filter(
            checkout_session__metadata__coursePaymentSeed=True,
            status=PaymentTransactionStatus.FAILED,
        ).count()
        == 1
    )

    enrolled_checkout = sessions.get(
        user__email=ENROLLED_USER_EMAIL,
        source_type="course_enrollment",
    )
    assert enrolled_checkout.status == CheckoutSessionStatus.FAILED
    assert enrolled_checkout.order.status == PaymentOrderStatus.FAILED
    assert enrolled_checkout.failure_reason
    assert sessions.filter(
        user__email=ENROLLED_USER_EMAIL,
        source_type="course_enrollment_retry",
        status=CheckoutSessionStatus.PENDING,
    ).exists()

    paperwork_adjustment = sessions.get(
        user__email=PAPERWORK_USER_EMAIL,
        source_type="course_enrollment_adjustment",
    )
    assert paperwork_adjustment.status == CheckoutSessionStatus.REQUIRES_ACTION
    assert paperwork_adjustment.amount == 500
    assert paperwork_adjustment.source_id in {str(uuid) for uuid in enrollment_uuids}

    primary_source_ids = set(
        sessions.filter(source_type="course_enrollment").values_list(
            "source_id",
            flat=True,
        )
    )
    assert primary_source_ids == {str(uuid) for uuid in course_offer_uuids}

    partial_refund = PaymentRefund.objects.get(
        provider_reference__endswith="REFUND-PARTIAL",
    )
    assert partial_refund.status == PaymentRefundStatus.SUCCEEDED
    assert partial_refund.checkout_session.user.email == FAILED_EXAM_USER_EMAIL
    assert partial_refund.checkout_session.order.status == (PaymentOrderStatus.PARTIALLY_REFUNDED)

    pending_refund = PaymentRefund.objects.get(
        provider_reference__endswith="REFUND-PENDING",
    )
    assert pending_refund.status == PaymentRefundStatus.PENDING
    assert pending_refund.checkout_session.user.email == EXAM_READY_USER_EMAIL

    # A learner still on an active course with an instalment due gets part of
    # the payment back, never all of it: a full refund beside a debt contradicts itself.
    materials_refund = PaymentRefund.objects.get(
        provider_reference__endswith="REFUND-MATERIALS",
    )
    assert materials_refund.status == PaymentRefundStatus.SUCCEEDED
    assert materials_refund.checkout_session.user.email == PAPERWORK_USER_EMAIL
    assert materials_refund.checkout_session.order.status == (PaymentOrderStatus.PARTIALLY_REFUNDED)
    paperwork_payment = CoursePayment.objects.get(
        provider_reference=materials_refund.checkout_session.provider_reference,
    )
    assert paperwork_payment.status == CoursePaymentStatus.PARTIALLY_REFUNDED
    assert 0 < paperwork_payment.refunded_amount < paperwork_payment.amount
    assert paperwork_payment.refunded_at is not None

    failed_exam_payment = CoursePayment.objects.get(
        provider_reference=partial_refund.checkout_session.provider_reference,
    )
    assert failed_exam_payment.status == CoursePaymentStatus.PARTIALLY_REFUNDED
    assert 0 < failed_exam_payment.refunded_amount < failed_exam_payment.amount

    assert (
        PaymentComplaint.objects.filter(
            metadata__coursePaymentSeed=True,
            status=PaymentComplaintStatus.RESOLVED,
        ).count()
        == 2
    )
    assert (
        PaymentComplaint.objects.filter(
            metadata__coursePaymentSeed=True,
            status=PaymentComplaintStatus.IN_REVIEW,
        ).count()
        == 1
    )
    assert (
        PaymentComplaint.objects.filter(
            metadata__coursePaymentSeed=True,
            status=PaymentComplaintStatus.NEW,
        ).count()
        == 1
    )

    assert (
        PaymentPayout.objects.filter(
            seller_account__source_id=str(school.uuid),
            metadata__coursePaymentSeed=True,
            status=PaymentPayoutStatus.PAID,
        ).count()
        == 1
    )
    assert (
        PaymentPayout.objects.filter(
            seller_account__source_id=str(school.uuid),
            metadata__coursePaymentSeed=True,
            status=PaymentPayoutStatus.PENDING,
        ).count()
        == 1
    )


def test_demo_internal_exams_name_an_examiner_who_may_sign_them():
    """The exam form refuses to save an internal exam without an examiner, so a
    seeded one without failed the first edit of a QA session.
    """
    seed_demo_schools(create_users(), timezone.now())

    internal = CourseExam.objects.filter(kind=CourseExamKind.INTERNAL).select_related("examiner")
    assert internal.exists()
    for exam in internal:
        assert exam.scheduled_at is not None
        assert exam.examiner is not None
        assert exam.examiner.school_id == exam.school_id
        assert has_any_school_permission(exam.examiner, EXAM_MANAGE_PERMISSION_KEYS)
    assert not CourseExam.objects.filter(kind=CourseExamKind.STATE, examiner__isnull=False).exists()


def test_demo_school_data_seeds_document_and_exam_readiness_states():
    users = create_users()
    now = timezone.now()

    seed_demo_schools(users, now)

    school = get_managed_school()
    enrollments_by_email = {
        enrollment.user.email: enrollment
        for enrollment in CourseEnrollment.objects.select_related("user").filter(
            school=school,
            user__email__in=(
                DEMO_USER_EMAIL,
                ENROLLED_USER_EMAIL,
                PAPERWORK_USER_EMAIL,
                EXAM_READY_USER_EMAIL,
                FAILED_EXAM_USER_EMAIL,
                PASSED_USER_EMAIL,
            ),
        )
    }

    documents = CourseDocument.objects.filter(enrollment__in=enrollments_by_email.values())
    assert set(documents.values_list("status", flat=True)) == {
        CourseDocumentStatus.ACCEPTED,
        CourseDocumentStatus.MISSING,
        CourseDocumentStatus.RECEIVED,
        CourseDocumentStatus.NEEDS_CORRECTION,
        CourseDocumentStatus.PENDING,
        CourseDocumentStatus.REJECTED,
    }

    enrolled_pkk = documents.get(
        enrollment=enrollments_by_email[ENROLLED_USER_EMAIL],
        type="PKK",
    )
    assert enrolled_pkk.status == CourseDocumentStatus.RECEIVED
    assert enrolled_pkk.verified_by is None

    paperwork_documents = {
        document.type: document
        for document in documents.filter(enrollment=enrollments_by_email[PAPERWORK_USER_EMAIL])
    }
    assert paperwork_documents["PKK"].status == CourseDocumentStatus.NEEDS_CORRECTION
    assert paperwork_documents["MEDICAL_CERTIFICATE"].status == CourseDocumentStatus.REJECTED
    assert paperwork_documents["OTHER"].status == CourseDocumentStatus.PENDING

    exam_ready = enrollments_by_email[EXAM_READY_USER_EMAIL]
    assert exam_ready.requirement_status.theory_passed_in_word is True
    assert exam_ready.requirement_status.internal_theory_exam_passed is True
    assert exam_ready.requirement_status.internal_practical_exam_passed is True
    assert CourseExam.objects.filter(
        enrollment=exam_ready,
        kind=CourseExamKind.STATE,
        type=CourseExamType.PRACTICAL,
        status=CourseExamStatus.SCHEDULED,
    ).exists()

    failed_exam = enrollments_by_email[FAILED_EXAM_USER_EMAIL]
    assert CourseExam.objects.filter(
        enrollment=failed_exam,
        kind=CourseExamKind.STATE,
        type=CourseExamType.PRACTICAL,
        status=CourseExamStatus.FAILED,
        practice_passed=False,
    ).exists()
    assert CourseExam.objects.filter(
        enrollment=failed_exam,
        kind=CourseExamKind.STATE,
        type=CourseExamType.PRACTICAL,
        status=CourseExamStatus.SCHEDULED,
    ).exists()

    passed = enrollments_by_email[PASSED_USER_EMAIL]
    assert CourseExam.objects.filter(
        enrollment=passed,
        kind=CourseExamKind.STATE,
        type=CourseExamType.PRACTICAL,
        status=CourseExamStatus.PASSED,
        practice_passed=True,
    ).exists()


def test_demo_school_data_registers_scenario_roots_for_scenario_cleanup():
    users = create_users()
    now = timezone.now()

    seed_demo_schools(users, now)

    school = get_managed_school()
    scenario_key = f"demo:school:{DEMO_MANAGED_SCHOOL_SLUG}"

    curated_enrollments = CourseEnrollment.objects.filter(
        school=school,
        user__email__in=CURATED_STUDENT_EMAILS,
    )
    curated_memberships = SchoolStaffMembership.objects.filter(
        user__email__in=CURATED_STAFF_EMAILS,
    )
    assert curated_enrollments.count() == 7
    assert curated_memberships.count() == 7
    assert InstructorAssignmentProposal.objects.filter(school=school).count() == 1
    assert SchoolAnnouncement.objects.filter(school=school).count() == 2
    assert SchoolStaffJoinRequest.objects.filter(school=school).count() == 2

    # Every seeded root type is registered; curated per-instructor availability is the one
    # deliberate exception. The background lesson and notification counts depend on the scheduler,
    # so they come from the persisted rows rather than a constant.
    background_instructor_memberships = SchoolStaffMembership.objects.filter(
        school=school,
        user__email__startswith="bg-instr-",
    )
    background_student_enrollments = CourseEnrollment.objects.filter(
        school=school,
        user__email__startswith="bg-student-",
    )
    background_lessons = DrivingLesson.objects.filter(
        school=school,
        enrollment__user__email__startswith="bg-student-",
    )
    background_slots = InstructorAvailabilitySlot.objects.filter(
        school=school,
        instructor__in=background_instructor_memberships,
    )
    background_vehicles = SchoolVehicle.objects.filter(
        school=school,
        registration_number__in=[v["registration_number"] for v in BACKGROUND_FLEET],
    )
    background_payments = CoursePayment.objects.filter(
        enrollment__in=background_student_enrollments,
    )
    expected_background_roots = (
        2 * background_instructor_memberships.count()
        + 2 * background_student_enrollments.count()
        # The archived learner, the course and its payment.
        + 3
        * CourseEnrollment.objects.filter(
            school=school, user__email__startswith=BACKGROUND_ARCHIVED_EMAIL_PREFIX
        ).count()
        + background_lessons.count()
        + background_slots.count()
        + background_vehicles.count()
        + background_payments.count()
    )
    expected_notification_roots = (
        UserNotification.objects.count() + UserNotificationDelivery.objects.count()
    )
    assert count_scenario(scenario_key) == (
        CURATED_SCENARIO_ROOTS + expected_notification_roots + expected_background_roots
    )
    registered = {(type(obj).__name__, obj.pk) for obj in iter_scenario_objects(scenario_key)}
    for membership in background_instructor_memberships:
        assert ("SchoolStaffMembership", membership.pk) in registered
        assert ("User", membership.user_id) in registered
    for enrollment in background_student_enrollments:
        assert ("CourseEnrollment", enrollment.pk) in registered
        assert ("User", enrollment.user_id) in registered
    for lesson in background_lessons:
        assert ("DrivingLesson", lesson.pk) in registered
    for slot in background_slots:
        assert ("InstructorAvailabilitySlot", slot.pk) in registered
    for vehicle in background_vehicles:
        assert ("SchoolVehicle", vehicle.pk) in registered
    for payment in background_payments:
        assert ("CoursePayment", payment.pk) in registered
    for enrollment in curated_enrollments:
        assert ("CourseEnrollment", enrollment.pk) in registered
    for membership in curated_memberships:
        assert ("SchoolStaffMembership", membership.pk) in registered

    curated_payment = CoursePayment.objects.filter(
        enrollment__user__email__in=CURATED_STUDENT_EMAILS,
    ).first()
    assert curated_payment is not None
    assert ("CoursePayment", curated_payment.pk) in registered

    curated_checkout_sessions = PaymentCheckoutSession.objects.filter(
        user__email__in=CURATED_STUDENT_EMAILS,
    )
    assert curated_checkout_sessions.count() == 9
    for session in curated_checkout_sessions:
        assert ("PaymentCheckoutSession", session.pk) in registered

    payouts = PaymentPayout.objects.all()
    assert payouts.count() == 2
    for payout in payouts:
        assert ("PaymentPayout", payout.pk) in registered

    # Notifications a domain service emits while seeding are registered too,
    # or they stay in the demo users' inbox after a reset.
    assert UserNotification.objects.filter(
        user__email__in=CURATED_STUDENT_EMAILS,
        type=UserNotificationType.INSTRUCTOR_ASSIGNED,
    ).exists()
    assert UserNotification.objects.filter(user__email__in=CURATED_STUDENT_EMAILS).exists()
    for notification in UserNotification.objects.all():
        assert ("UserNotification", notification.pk) in registered
    for delivery in UserNotificationDelivery.objects.all():
        assert ("UserNotificationDelivery", delivery.pk) in registered

    school_wide_slot = InstructorAvailabilitySlot.objects.filter(
        school=school,
        instructor__isnull=True,
    ).first()
    assert school_wide_slot is not None
    assert ("InstructorAvailabilitySlot", school_wide_slot.pk) in registered

    instructor_membership = SchoolStaffMembership.objects.get(
        school=school,
        user__email=INSTRUCTOR_USER_EMAIL,
    )
    curated_instructor_slot = InstructorAvailabilitySlot.objects.filter(
        school=school,
        instructor=instructor_membership,
    ).first()
    assert curated_instructor_slot is not None
    assert ("InstructorAvailabilitySlot", curated_instructor_slot.pk) not in registered


def test_delete_scenario_removes_registered_school_workflow_and_cascades():
    users = create_users()
    now = timezone.now()

    seed_demo_schools(users, now)

    school = get_managed_school()
    secondary_school = DrivingSchool.objects.get(name=DEMO_SECONDARY_SCHOOL_NAME)
    scenario_key = f"demo:school:{DEMO_MANAGED_SCHOOL_SLUG}"
    offer_ids = set(SchoolCourseOffer.objects.filter(school=school).values_list("id", flat=True))

    background_instructor_memberships = SchoolStaffMembership.objects.filter(
        school=school,
        user__email__startswith="bg-instr-",
    )
    background_student_enrollments = CourseEnrollment.objects.filter(
        school=school,
        user__email__startswith="bg-student-",
    )
    background_lessons = DrivingLesson.objects.filter(
        school=school,
        enrollment__user__email__startswith="bg-student-",
    )
    background_slots = InstructorAvailabilitySlot.objects.filter(
        school=school,
        instructor__in=background_instructor_memberships,
    )
    background_vehicles = SchoolVehicle.objects.filter(
        school=school,
        registration_number__in=[v["registration_number"] for v in BACKGROUND_FLEET],
    )
    background_payments = CoursePayment.objects.filter(
        enrollment__in=background_student_enrollments,
    )
    expected_background_roots = (
        2 * background_instructor_memberships.count()
        + 2 * background_student_enrollments.count()
        # The archived learner, the course and its payment.
        + 3
        * CourseEnrollment.objects.filter(
            school=school, user__email__startswith=BACKGROUND_ARCHIVED_EMAIL_PREFIX
        ).count()
        + background_lessons.count()
        + background_slots.count()
        + background_vehicles.count()
        + background_payments.count()
    )
    expected_notification_roots = (
        UserNotification.objects.count() + UserNotificationDelivery.objects.count()
    )
    assert background_lessons.exists()
    assert background_vehicles.exists()

    deleted_count = delete_scenario(scenario_key)

    # `DrivingLesson.vehicle` is SET_NULL, so lessons and vehicles deleted in one call
    # never raise, whatever their registration order.
    assert deleted_count == (
        CURATED_SCENARIO_ROOTS + expected_notification_roots + expected_background_roots
    )
    assert count_scenario(scenario_key) == 0
    assert not SchoolStaffMembership.objects.filter(
        school=school,
        user__email__startswith="bg-instr-",
    ).exists()
    assert not CourseEnrollment.objects.filter(
        school=school,
        user__email__startswith="bg-student-",
    ).exists()
    assert not DrivingLesson.objects.filter(
        school=school,
        enrollment__user__email__startswith="bg-student-",
    ).exists()
    assert not InstructorAvailabilitySlot.objects.filter(
        school=school,
        instructor__in=background_instructor_memberships,
    ).exists()
    assert not SchoolVehicle.objects.filter(
        school=school,
        registration_number__in=[v["registration_number"] for v in BACKGROUND_FLEET],
    ).exists()
    assert not CourseEnrollment.objects.filter(user__email__in=CURATED_STUDENT_EMAILS).exists()
    assert not SchoolStaffMembership.objects.filter(user__email__in=CURATED_STAFF_EMAILS).exists()
    assert not InstructorAssignmentProposal.objects.filter(school=school).exists()
    assert not SchoolAnnouncement.objects.filter(school=school).exists()
    assert not SchoolStaffJoinRequest.objects.filter(school=school).exists()

    # Dependents whose FK to CourseEnrollment cascades transitively.
    assert not CourseDocument.objects.filter(
        enrollment__user__email__in=CURATED_STUDENT_EMAILS,
    ).exists()
    assert not CourseExam.objects.filter(
        enrollment__user__email__in=CURATED_STUDENT_EMAILS,
    ).exists()
    assert not DrivingLesson.objects.filter(
        enrollment__user__email__in=CURATED_STUDENT_EMAILS,
    ).exists()
    assert not CourseRequirementStatus.objects.filter(
        enrollment__user__email__in=CURATED_STUDENT_EMAILS,
    ).exists()
    assert not CourseInstructorAssignmentHistory.objects.filter(
        enrollment__user__email__in=CURATED_STUDENT_EMAILS,
    ).exists()

    # Real school and offer provenance is untouched.
    assert DrivingSchool.objects.filter(pk=school.pk).exists()
    assert DrivingSchool.objects.filter(pk=secondary_school.pk).exists()
    assert SchoolCourseOffer.objects.filter(id__in=offer_ids).exists()

    # Registered CoursePayment rows are removed directly, so the SET_NULL
    # on_delete behavior on CoursePayment.enrollment never leaves an orphan.
    assert not CoursePayment.objects.filter(
        enrollment__user__email__in=CURATED_STUDENT_EMAILS,
    ).exists()

    # Registered UserNotification rows created by seeding are removed too.
    assert not UserNotification.objects.filter(
        user__email__in=CURATED_STUDENT_EMAILS,
        title__in=[
            "Nadchodząca jazda praktyczna",
            "Nowa propozycja terminu jazdy",
            "Nowe ogłoszenie szkoły",
        ],
    ).exists()

    # Registered school-wide (instructor=None) availability rows are removed too.
    assert not InstructorAvailabilitySlot.objects.filter(
        school=school,
        instructor__isnull=True,
    ).exists()

    # Registered payments-chain checkout sessions and provider payouts are
    # removed directly, and their CASCADE dependents (orders, transactions,
    # refunds, complaints, billing documents) go with them.
    assert not PaymentCheckoutSession.objects.filter(
        user__email__in=CURATED_STUDENT_EMAILS,
    ).exists()
    assert not PaymentPayout.objects.exists()
    assert not PaymentOrder.objects.filter(
        checkout_session__user__email__in=CURATED_STUDENT_EMAILS,
    ).exists()
    assert not PaymentTransaction.objects.filter(
        checkout_session__user__email__in=CURATED_STUDENT_EMAILS,
    ).exists()
    assert not PaymentRefund.objects.filter(
        checkout_session__user__email__in=CURATED_STUDENT_EMAILS,
    ).exists()
    assert not PaymentComplaint.objects.filter(
        checkout_session__user__email__in=CURATED_STUDENT_EMAILS,
    ).exists()


def test_seed_demo_data_command_reset_removes_synthetic_school_workflow(seeded_questions):
    call_command("seed_demo_data", "--with-synthetic-school-data")
    school = DrivingSchool.objects.get(name=DEMO_MANAGED_SCHOOL_NAME)
    offer_ids = set(SchoolCourseOffer.objects.filter(school=school).values_list("id", flat=True))
    scenario_key = f"demo:school:{DEMO_MANAGED_SCHOOL_SLUG}"
    assert count_scenario(scenario_key) > 0
    assert (
        InstructorAvailabilitySlot.objects.filter(
            school=school,
            instructor__isnull=True,
        ).count()
        > 0
    )

    stdout = StringIO()
    call_command("seed_demo_data", "--reset-demo-school-data", stdout=stdout)

    assert count_scenario(scenario_key) == 0
    assert list(iter_scenario_objects(scenario_key)) == []
    assert (
        InstructorAvailabilitySlot.objects.filter(
            school=school,
            instructor__isnull=True,
        ).count()
        == 0
    )
    assert not SchoolStaffMembership.objects.filter(
        school=school,
        user__email__in=CURATED_STAFF_EMAILS,
    ).exists()
    assert not CourseEnrollment.objects.filter(
        school=school,
        user__email__in=CURATED_STUDENT_EMAILS,
    ).exists()
    assert not InstructorAssignmentProposal.objects.filter(school=school).exists()
    assert not SchoolAnnouncement.objects.filter(school=school).exists()
    assert not SchoolStaffJoinRequest.objects.filter(school=school).exists()

    # Cascade-dependent rows go with their enrollment roots,
    # and the registered background layer is removed by the reset too.
    assert not DrivingLesson.objects.filter(
        school=school,
        enrollment__user__email__in=CURATED_STUDENT_EMAILS,
    ).exists()
    assert not CourseDocument.objects.filter(
        enrollment__school=school,
        enrollment__user__email__in=CURATED_STUDENT_EMAILS,
    ).exists()
    assert not SchoolStaffMembership.objects.filter(
        school=school,
        user__email__startswith="bg-instr-",
    ).exists()
    assert not CourseEnrollment.objects.filter(
        school=school,
        user__email__startswith="bg-student-",
    ).exists()
    assert not DrivingLesson.objects.filter(
        school=school,
        enrollment__user__email__startswith="bg-student-",
    ).exists()
    assert not SchoolVehicle.objects.filter(
        school=school,
        registration_number__in=[v["registration_number"] for v in BACKGROUND_FLEET],
    ).exists()

    # Real, non-synthetic rows for this school are untouched.
    assert DrivingSchool.objects.filter(pk=school.pk).exists()
    assert SchoolCourseOffer.objects.filter(id__in=offer_ids).exists()

    output = stdout.getvalue()
    assert "Removed" in output
    assert "registry-tracked synthetic object" in output
    # No "Known gaps" header over an empty list:
    # it would claim that something survived the reset.
    assert "Known gaps" not in output
    assert "background-layer fleet" not in output


def test_seed_demo_data_command_reset_unseeded_scenario_is_safe_noop(seeded_questions):
    call_command("seed_school_course_offers", reset=True)
    school = DrivingSchool.objects.get(name=DEMO_MANAGED_SCHOOL_NAME)

    stdout = StringIO()
    call_command("seed_demo_data", "--reset-demo-school-data", stdout=stdout)

    assert "Removed 0 registry-tracked synthetic object" in stdout.getvalue()
    assert DrivingSchool.objects.filter(pk=school.pk).exists()


def test_seed_demo_data_command_reset_twice_in_a_row_is_safe(seeded_questions):
    call_command("seed_demo_data", "--with-synthetic-school-data")

    first_stdout = StringIO()
    call_command("seed_demo_data", "--reset-demo-school-data", stdout=first_stdout)
    assert "Removed 0 registry-tracked synthetic object" not in first_stdout.getvalue()

    second_stdout = StringIO()
    call_command("seed_demo_data", "--reset-demo-school-data", stdout=second_stdout)
    assert "Removed 0 registry-tracked synthetic object" in second_stdout.getvalue()


def test_demo_school_data_is_idempotent_for_real_managed_school_records():
    users = create_users()
    now = timezone.now()

    seed_demo_schools(users, now)
    school = get_managed_school()
    first_counts = {
        "memberships": SchoolStaffMembership.objects.filter(school=school).count(),
        "enrollments": CourseEnrollment.objects.filter(school=school).count(),
        "payments": CoursePayment.objects.filter(enrollment__school=school).count(),
        "instructor_assignment_history": CourseInstructorAssignmentHistory.objects.filter(
            school=school,
        ).count(),
        "instructor_assignment_proposals": InstructorAssignmentProposal.objects.filter(
            school=school,
        ).count(),
        "announcements": SchoolAnnouncement.objects.filter(school=school).count(),
        "availability": InstructorAvailabilitySlot.objects.filter(school=school).count(),
        "bookable_slots": InstructorBookableLessonSlot.objects.filter(
            school=school,
        ).count(),
        "lessons": DrivingLesson.objects.filter(school=school).count(),
        "join_requests": SchoolStaffJoinRequest.objects.filter(school=school).count(),
        "documents": CourseDocument.objects.filter(
            enrollment__school=school,
            enrollment__user__email__in=DEMO_EMAILS,
        ).count(),
        "exams": CourseExam.objects.filter(
            enrollment__school=school,
            enrollment__user__email__in=DEMO_EMAILS,
        ).count(),
        "course_payment_checkouts": PaymentCheckoutSession.objects.filter(
            metadata__coursePaymentSeed=True,
        ).count(),
        "course_payment_orders": PaymentOrder.objects.filter(
            checkout_session__metadata__coursePaymentSeed=True,
        ).count(),
        "course_payment_transactions": PaymentTransaction.objects.filter(
            checkout_session__metadata__coursePaymentSeed=True,
        ).count(),
        "course_payment_refunds": PaymentRefund.objects.filter(
            metadata__coursePaymentSeed=True,
        ).count(),
        "course_payment_complaints": PaymentComplaint.objects.filter(
            metadata__coursePaymentSeed=True,
        ).count(),
        "course_payment_payouts": PaymentPayout.objects.filter(
            metadata__coursePaymentSeed=True,
        ).count(),
    }

    create_demo_school_data(
        student=users["student"],
        enrolled=users["enrolled"],
        paperwork=users["paperwork"],
        exam_ready=users["exam_ready"],
        failed_exam=users["failed_exam"],
        passed=users["passed"],
        owner=users["owner"],
        manager=users["manager"],
        instructor=users["instructor"],
        instructor_two_schools=users["instructor_two_schools"],
        support=users["support"],
        candidate=users["candidate"],
        now=now,
    )

    assert (
        SchoolStaffMembership.objects.filter(school=school).count() == first_counts["memberships"]
    )
    assert CourseEnrollment.objects.filter(school=school).count() == first_counts["enrollments"]
    assert (
        CoursePayment.objects.filter(enrollment__school=school).count() == first_counts["payments"]
    )
    assert (
        CourseInstructorAssignmentHistory.objects.filter(school=school).count()
        == first_counts["instructor_assignment_history"]
    )
    assert (
        InstructorAssignmentProposal.objects.filter(school=school).count()
        == first_counts["instructor_assignment_proposals"]
    )
    assert SchoolAnnouncement.objects.filter(school=school).count() == first_counts["announcements"]
    assert (
        InstructorAvailabilitySlot.objects.filter(school=school).count()
        == first_counts["availability"]
    )
    assert (
        InstructorBookableLessonSlot.objects.filter(school=school).count()
        == first_counts["bookable_slots"]
    )
    assert DrivingLesson.objects.filter(school=school).count() == first_counts["lessons"]
    assert (
        SchoolStaffJoinRequest.objects.filter(school=school).count()
        == first_counts["join_requests"]
    )
    assert (
        CourseDocument.objects.filter(
            enrollment__school=school,
            enrollment__user__email__in=DEMO_EMAILS,
        ).count()
        == first_counts["documents"]
    )
    assert (
        CourseExam.objects.filter(
            enrollment__school=school,
            enrollment__user__email__in=DEMO_EMAILS,
        ).count()
        == first_counts["exams"]
    )
    assert (
        PaymentCheckoutSession.objects.filter(metadata__coursePaymentSeed=True).count()
        == first_counts["course_payment_checkouts"]
    )
    assert (
        PaymentOrder.objects.filter(
            checkout_session__metadata__coursePaymentSeed=True,
        ).count()
        == first_counts["course_payment_orders"]
    )
    assert (
        PaymentTransaction.objects.filter(
            checkout_session__metadata__coursePaymentSeed=True,
        ).count()
        == first_counts["course_payment_transactions"]
    )
    assert (
        PaymentRefund.objects.filter(metadata__coursePaymentSeed=True).count()
        == first_counts["course_payment_refunds"]
    )
    assert (
        PaymentComplaint.objects.filter(metadata__coursePaymentSeed=True).count()
        == first_counts["course_payment_complaints"]
    )
    assert (
        PaymentPayout.objects.filter(metadata__coursePaymentSeed=True).count()
        == first_counts["course_payment_payouts"]
    )
    assert_deprecated_schools_are_absent()


def test_demo_theory_progress_builds_realistic_learning_personas(seeded_questions):
    users = create_demo_users()
    now = timezone.now()
    questions = pick_demo_questions()

    create_demo_theory_progress(users=users, questions=questions, now=now)

    assert not TheoryPracticeAnswer.objects.filter(user=users["new"]).exists()
    assert not ExamSession.objects.filter(user=users["new"]).exists()

    theory_heavy_answers = TheoryPracticeAnswer.objects.filter(
        user=users["theory_heavy"],
    )
    assert theory_heavy_answers.filter(is_correct=True).count() == (THEORY_HEAVY_CORRECT_ANSWERS)
    assert theory_heavy_answers.filter(is_correct=False).count() == (THEORY_HEAVY_WRONG_ANSWERS)
    theory_heavy_summary = get_theory_summary(users["theory_heavy"])
    assert theory_heavy_summary["accuracy"] == 97
    assert theory_heavy_summary["mistakesCount"] > 0

    enrolled_summary = get_theory_summary(users["enrolled"])
    assert enrolled_summary["answeredQuestions"] > 0
    assert enrolled_summary["mistakesCount"] > 0

    exam_ready_summary = get_theory_summary(users["exam_ready"])
    assert exam_ready_summary["examAttemptsCount"] == 2
    assert exam_ready_summary["bestExamScore"] >= PASS_SCORE

    failed_exam_summary = get_theory_summary(users["failed_exam"])
    assert failed_exam_summary["examAttemptsCount"] == 2
    assert failed_exam_summary["bestExamScore"] < PASS_SCORE
    assert failed_exam_summary["mistakesCount"] > 0

    passed_summary = get_theory_summary(users["passed"])
    assert passed_summary["examAttemptsCount"] == 3
    assert passed_summary["bestExamScore"] == MAX_SCORE
    assert passed_summary["lastExamScore"] == MAX_SCORE
    assert passed_summary["mistakesCount"] == 0


def test_full_seed_adds_background_layer():
    users = create_users()
    now = timezone.now()

    seed_demo_schools(users, now)

    school = get_managed_school()
    background_lessons = DrivingLesson.objects.filter(
        school=school,
        enrollment__user__email__startswith="bg-student-",
    )
    assert background_lessons.count() >= BACKGROUND_LESSON_MINIMUM
    assert (
        SchoolStaffMembership.objects.filter(
            school=school,
            user__email__startswith="bg-instr-",
            status=SchoolStaffMembershipStatus.ACTIVE,
        ).count()
        == BACKGROUND_INSTRUCTOR_COUNT
    )
    assert (
        CourseEnrollment.objects.filter(
            school=school,
            user__email__startswith="bg-student-",
        ).count()
        == BACKGROUND_STUDENT_COUNT
    )


def test_full_seed_background_layer_has_representative_variety():
    users = create_users()
    now = timezone.now()

    seed_demo_schools(users, now)

    school = get_managed_school()
    background_enrollments = CourseEnrollment.objects.filter(
        school=school,
        user__email__startswith="bg-student-",
    )
    assert background_enrollments.count() == BACKGROUND_STUDENT_COUNT

    assert background_enrollments.filter(
        assigned_instructor__isnull=True,
        instructor_name="",
    ).exists()
    assert background_enrollments.filter(status=CourseEnrollmentStatus.SUSPENDED).exists()
    assert background_enrollments.filter(practice_done__gte=F("practice_required")).exists()
    assert background_enrollments.filter(practice_done__lt=F("practice_required")).exists()

    progress_pairs = set(background_enrollments.values_list("theory_done", "practice_done"))
    assert len(progress_pairs) >= 5


def test_full_seed_background_layer_has_representative_instructor_variety():
    users = create_users()
    now = timezone.now()

    seed_demo_schools(users, now)

    school = get_managed_school()
    memberships = list(
        SchoolStaffMembership.objects.filter(
            school=school,
            user__email__startswith="bg-instr-",
            status=SchoolStaffMembershipStatus.ACTIVE,
        ).order_by("user__email")
    )
    assert len(memberships) == BACKGROUND_INSTRUCTOR_COUNT

    category_sets = {tuple(membership.categories) for membership in memberships}
    assert len(category_sets) >= 4

    weekly_slot_counts = [
        InstructorAvailabilitySlot.objects.filter(
            school=school,
            instructor=membership,
            date__isnull=True,
            is_available=True,
        ).count()
        for membership in memberships
    ]
    persona_indices = (
        BACKGROUND_LOW_AVAILABILITY_INSTRUCTOR_INDEX,
        BACKGROUND_HEAVY_LOAD_INSTRUCTOR_INDEX,
    )
    typical_counts = [
        count for index, count in enumerate(weekly_slot_counts) if index not in persona_indices
    ]
    low_count = weekly_slot_counts[BACKGROUND_LOW_AVAILABILITY_INSTRUCTOR_INDEX]
    heavy_count = weekly_slot_counts[BACKGROUND_HEAVY_LOAD_INSTRUCTOR_INDEX]
    assert low_count <= 1
    assert low_count < min(typical_counts)
    assert low_count < heavy_count < max(typical_counts)

    leave_exceptions = InstructorAvailabilitySlot.objects.filter(
        school=school,
        instructor__in=memberships,
        date__isnull=False,
        is_available=False,
    )
    assert leave_exceptions.count() >= 5
    assert leave_exceptions.values("instructor").distinct().count() == 1


def test_full_seed_preserves_showcases_with_background_volume():
    users = create_users()
    now = timezone.now()

    seed_demo_schools(users, now)

    school = get_managed_school()
    enrollment = CourseEnrollment.objects.get(
        school=school,
        user=users["student"],
        category="B",
    )
    assert DrivingLesson.objects.filter(
        enrollment=enrollment,
        status=DrivingLessonStatus.PROPOSED,
    ).exists()

    booking_date = get_demo_student_booking_slot_date(now)
    bookable_slot = InstructorBookableLessonSlot.objects.get(
        school=school,
        instructor=enrollment.assigned_instructor,
        date=booking_date,
        starts_at=time(8, 0),
        ends_at=time(9, 30),
    )
    client = authenticated_client(users["student"])
    response = client.get(
        f"/api/v1/schools/my-courses/{enrollment.uuid}/lessons/available-slots/",
        {
            "dateFrom": booking_date.isoformat(),
            "dateTo": booking_date.isoformat(),
            "durationMinutes": 90,
            "stepMinutes": 30,
        },
    )
    assert response.status_code == 200
    [day] = response.data["days"]
    assert any(slot["bookableSlotUuid"] == str(bookable_slot.uuid) for slot in day["slots"])


def test_seed_demo_data_command_without_flag_skips_synthetic_school_workflow(seeded_questions):
    call_command("seed_demo_data")

    school = DrivingSchool.objects.get(name=DEMO_MANAGED_SCHOOL_NAME)
    assert not SchoolStaffMembership.objects.filter(school=school).exists()
    assert not CourseEnrollment.objects.filter(school=school).exists()
    assert not CourseInstructorAssignmentHistory.objects.filter(school=school).exists()
    assert not InstructorAssignmentProposal.objects.filter(school=school).exists()
    assert not SchoolAnnouncement.objects.filter(school=school).exists()
    assert not SchoolStaffJoinRequest.objects.filter(school=school).exists()
    assert not DrivingLesson.objects.filter(school=school).exists()
    assert not SchoolServiceOrder.objects.exists()

    demo_user_emails = set(DEMO_EMAILS) - {ADMIN_USER_EMAIL}
    assert get_user_model().objects.filter(email__in=demo_user_emails).count() == len(
        demo_user_emails
    )
    # Invented names belong to a presentation profile; the default seed keeps its own.
    assert get_user_model().objects.get(email=DEMO_USER_EMAIL).get_full_name() == "Jan Testowy"


def test_seed_demo_data_command_with_flag_creates_synthetic_school_workflow(seeded_questions):
    call_command("seed_demo_data", "--with-synthetic-school-data")

    school = DrivingSchool.objects.get(name=DEMO_MANAGED_SCHOOL_NAME)
    assert SchoolStaffMembership.objects.filter(school=school).exists()
    assert CourseEnrollment.objects.filter(school=school).exists()
    assert CourseInstructorAssignmentHistory.objects.filter(school=school).exists()
    assert SchoolAnnouncement.objects.filter(school=school).exists()
    assert DrivingLesson.objects.filter(school=school).exists()
    assert SchoolServiceOrder.objects.filter(
        service__school=school,
        user__email=NEW_USER_EMAIL,
    ).exists()


def test_seed_demo_data_command_with_flag_summarizes_background_personas_and_states(
    seeded_questions,
):
    stdout = StringIO()
    call_command("seed_demo_data", "--with-synthetic-school-data", stdout=stdout)

    output = stdout.getvalue()
    assert "kursant bez przypisanego instruktora" in output
    assert "kurs zawieszony" in output
    assert "pięć etapów postępu kursanta" in output
    assert "instruktor z małą dostępnością" in output
    assert "instruktor mocno obłożony" in output
    assert "instruktor na urlopie" in output
    assert "zróżnicowane kategorie uprawnień instruktorów tła" in output


def test_seed_demo_data_command_without_flag_omits_background_persona_summary(
    seeded_questions,
):
    stdout = StringIO()
    call_command("seed_demo_data", stdout=stdout)

    output = stdout.getvalue()
    assert "kursant bez przypisanego instruktora" not in output
    assert "instruktor na urlopie" not in output


def test_seed_demo_data_command_real_only_summary_states_zero_synthetic_records(
    seeded_questions,
):
    stdout = StringIO()
    call_command("seed_demo_data", stdout=stdout)

    output = stdout.getvalue()
    assert "REAL-only" in output
    assert "REAL + SYNTHETIC" not in output
    assert "0 syntetycznych rekordów zostało dodanych" in output
    assert "AUTOWERA" in output
    assert "OSK Bulwar" in output


def test_seed_demo_data_command_synthetic_school_summary_counts_live_records_across_reseed(
    seeded_questions,
):
    scenario_key = f"demo:school:{DEMO_MANAGED_SCHOOL_SLUG}"

    # Seed twice: the second reset leaves orphaned registry rows,
    # which must not double the reported numbers.
    call_command("seed_demo_data", "--with-synthetic-school-data")
    stdout = StringIO()
    call_command("seed_demo_data", "--with-synthetic-school-data", stdout=stdout)
    output = stdout.getvalue()

    assert "REAL + SYNTHETIC" in output
    assert "--reset-demo-school-data" in output

    # Independently derived live counts: iterate the registry (which skips dead
    # targets) and bucket by type - a different code path than the summary's
    # count_scenario_by_model, so these assertions are not tautological.
    live = list(iter_scenario_objects(scenario_key))
    live_enrollment_ids = [obj.pk for obj in live if isinstance(obj, CourseEnrollment)]
    enrollment_live = len(live_enrollment_ids)
    membership_live = sum(1 for obj in live if isinstance(obj, SchoolStaffMembership))
    lesson_live = sum(1 for obj in live if isinstance(obj, DrivingLesson))
    payment_live = sum(1 for obj in live if isinstance(obj, CoursePayment))
    document_live = CourseDocument.objects.filter(enrollment_id__in=live_enrollment_ids).count()
    exam_live = CourseExam.objects.filter(enrollment_id__in=live_enrollment_ids).count()

    assert enrollment_live > 0
    assert membership_live > 0
    assert lesson_live > 0
    assert payment_live > 0
    # CourseDocument/CourseExam are not registry-tracked (they cascade from
    # enrollments); before the fix these lines were structurally always 0.
    assert document_live > 0
    assert exam_live > 0

    assert f"- kursanci (CourseEnrollment): {enrollment_live}" in output
    assert f"- kadra (SchoolStaffMembership): {membership_live}" in output
    assert f"- lekcje (DrivingLesson): {lesson_live}" in output
    assert f"- dokumenty (CourseDocument): {document_live}" in output
    assert f"- płatności (CoursePayment): {payment_live}" in output
    assert f"- egzaminy (CourseExam): {exam_live}" in output

    # The repeated run really did orphan registry rows: the raw enrollment row
    # count exceeds the live count. The summary must report the live count, never
    # the doubled raw one.
    enrollment_ct = ContentType.objects.get_for_model(CourseEnrollment)
    raw_enrollment_rows = DemoSeedRecord.objects.filter(
        scenario_key=scenario_key,
        content_type=enrollment_ct,
    ).count()
    assert raw_enrollment_rows > enrollment_live
    assert f"- kursanci (CourseEnrollment): {raw_enrollment_rows}" not in output


def test_seed_demo_data_command_synthetic_reviews_summary_shows_count(seeded_questions):
    stdout = StringIO()
    call_command("seed_demo_data", "--with-synthetic-reviews", stdout=stdout)

    output = stdout.getvalue()
    assert "REAL + SYNTHETIC" in output
    scenario_key = f"demo:school:{DEMO_MANAGED_SCHOOL_SLUG}"
    review_count = count_scenario_by_model(scenario_key, SchoolReview)
    assert review_count > 0
    assert f"Zarejestrowane syntetyczne opinie (SchoolReview): {review_count}" in output


def test_seed_demo_data_command_honors_explicit_demo_school_slug(seeded_questions):
    call_command(
        "seed_demo_data",
        "--with-synthetic-school-data",
        "--demo-school",
        "warszawa-auto-kurs",
    )

    chosen_school = DrivingSchool.objects.get(slug="warszawa-auto-kurs")
    default_school = DrivingSchool.objects.get(name=DEMO_MANAGED_SCHOOL_NAME)

    assert SchoolStaffMembership.objects.filter(school=chosen_school).exists()
    assert CourseEnrollment.objects.filter(school=chosen_school).exists()
    assert DrivingLesson.objects.filter(school=chosen_school).exists()

    assert not SchoolStaffMembership.objects.filter(school=default_school).exists()
    assert not CourseEnrollment.objects.filter(school=default_school).exists()


def test_seed_demo_data_command_rejects_unknown_demo_school_slug(seeded_questions):
    with pytest.raises(CommandError, match="unknown-school-slug"):
        call_command(
            "seed_demo_data",
            "--with-synthetic-school-data",
            "--demo-school",
            "unknown-school-slug",
        )


def test_seed_demo_data_command_rejects_demo_school_missing_required_offer(seeded_questions):
    with pytest.raises(CommandError, match="active A offer"):
        call_command(
            "seed_demo_data",
            "--with-synthetic-school-data",
            "--demo-school",
            "warszawa-dobra-auto-szkola",
        )


def test_seed_demo_data_command_with_flag_is_idempotent_across_repeated_runs(seeded_questions):
    call_command("seed_demo_data", "--with-synthetic-school-data")
    school = DrivingSchool.objects.get(name=DEMO_MANAGED_SCHOOL_NAME)
    first_counts = {
        "memberships": SchoolStaffMembership.objects.filter(school=school).count(),
        "enrollments": CourseEnrollment.objects.filter(school=school).count(),
        "lessons": DrivingLesson.objects.filter(school=school).count(),
        "branches": Branch.objects.filter(school=school).count(),
        "service_orders": SchoolServiceOrder.objects.filter(
            service__school=school,
            user__email=NEW_USER_EMAIL,
        ).count(),
    }

    call_command("seed_demo_data", "--with-synthetic-school-data")

    # seed_school_course_offers resets and recreates real schools with a new
    # primary key on every run, so re-resolve the managed school by its stable
    # name rather than reusing the earlier (now stale) instance.
    school = DrivingSchool.objects.get(name=DEMO_MANAGED_SCHOOL_NAME)
    assert (
        SchoolStaffMembership.objects.filter(school=school).count() == first_counts["memberships"]
    )
    assert CourseEnrollment.objects.filter(school=school).count() == first_counts["enrollments"]
    assert DrivingLesson.objects.filter(school=school).count() == first_counts["lessons"]
    assert Branch.objects.filter(school=school).count() == first_counts["branches"]
    assert (
        SchoolServiceOrder.objects.filter(
            service__school=school,
            user__email=NEW_USER_EMAIL,
        ).count()
        == first_counts["service_orders"]
    )


def test_background_payments_produce_a_multi_month_revenue_trend(seeded_questions):
    """Background payments spread over the elapsed months of the year,
    so the revenue chart shows a trend.
    """
    call_command("seed_demo_data", "--with-synthetic-school-data")
    school = DrivingSchool.objects.get(name=DEMO_MANAGED_SCHOOL_NAME)
    now = timezone.now()

    paid_months = {
        (payment.paid_at.year, payment.paid_at.month)
        for payment in CoursePayment.objects.filter(
            enrollment__school=school,
            enrollment__user__email__startswith="bg-student-",
            status=CoursePaymentStatus.SUCCEEDED,
            paid_at__isnull=False,
        )
    }
    assert paid_months, "expected background payments with a paid_at date"
    # Every SUCCEEDED background payment lands in the current calendar year (the
    # finance chart filters paid_at__year) and they span several months.
    assert all(year == now.year for year, _ in paid_months)
    assert len(paid_months) >= min(3, now.month)

    # A failed-payment state is represented too (the model has no pending state).
    assert CoursePayment.objects.filter(
        enrollment__user__email__startswith="bg-student-",
        status=CoursePaymentStatus.FAILED,
    ).exists()

    # The finance dashboard selector now returns a non-flat month series.
    owner_membership = SchoolStaffMembership.objects.get(
        school=school,
        user__email=OWNER_USER_EMAIL,
    )
    finances = get_school_dashboard_finances(owner_membership, owner_membership.permissions)
    nonzero_months = [row for row in finances if row["revenue"] > 0]
    assert len(nonzero_months) >= min(3, now.month)


def test_demo_staff_personas_take_their_permissions_from_a_preset():
    users = create_users()
    seed_demo_schools(users, timezone.now())
    school = get_managed_school()
    narrow = {
        DOCS_CLERK_USER_EMAIL: DOCS_CLERK_WORK_PERMISSIONS,
        PRICING_CLERK_USER_EMAIL: PRICING_CLERK_WORK_PERMISSIONS,
    }
    memberships = SchoolStaffMembership.objects.filter(
        school=school,
        user__email__in=[*CURATED_STAFF_EMAILS, *narrow, IDLE_INSTRUCTOR_USER_EMAIL],
    ).select_related("user")

    assert memberships.count() == len(CURATED_STAFF_EMAILS) + len(narrow) + 1
    for membership in memberships:
        expected = narrow.get(membership.user.email)
        if expected is not None:
            assert membership.permissions == expected
        else:
            assert membership.permissions in WORK_PERMISSION_PRESETS.values(), membership.user.email
    support = memberships.get(user__email=SUPPORT_USER_EMAIL)
    assert support.permissions == OFFICE_WORK_PERMISSIONS
    assert "operations" in {module["key"] for module in resolve_school_modules(support.permissions)}


def test_demo_school_data_seeds_limited_role_and_empty_state_staff(seeded_questions):
    """A documents-only clerk, an offer/pricing-only clerk,
    and an instructor with no lessons yet -- stable personas for the limited-role
    and empty-state scenarios."""
    call_command("seed_demo_data", "--with-synthetic-school-data")
    school = DrivingSchool.objects.get(name=DEMO_MANAGED_SCHOOL_NAME)

    docs_clerk = SchoolStaffMembership.objects.get(school=school, user__email=DOCS_CLERK_USER_EMAIL)
    assert docs_clerk.permissions["canViewDocuments"] is True
    assert docs_clerk.permissions["canManageDocuments"] is False
    assert docs_clerk.permissions["canManagePricing"] is False

    pricing_clerk = SchoolStaffMembership.objects.get(
        school=school, user__email=PRICING_CLERK_USER_EMAIL
    )
    assert pricing_clerk.permissions["canManagePricing"] is True
    assert pricing_clerk.permissions["canViewStudents"] is False
    assert pricing_clerk.permissions["canViewDocuments"] is False

    idle_instructor = SchoolStaffMembership.objects.get(
        school=school, user__email=IDLE_INSTRUCTOR_USER_EMAIL
    )
    assert idle_instructor.categories == ["B"]
    assert not DrivingLesson.objects.filter(instructor=idle_instructor).exists()

    # All three memberships are registered under the school scenario, so the
    # selective reset removes them (the accounts stay, like every demo persona).
    call_command("seed_demo_data", "--reset-demo-school-data")
    assert not SchoolStaffMembership.objects.filter(
        school=school,
        user__email__in=[
            DOCS_CLERK_USER_EMAIL,
            PRICING_CLERK_USER_EMAIL,
            IDLE_INSTRUCTOR_USER_EMAIL,
        ],
    ).exists()


def test_demo_school_data_builds_a_multi_branch_school(seeded_questions):
    """The managed demo school gets a default branch plus
    two extra ones, staff and branch-scoped resources are spread across them, and
    the secondary school stays single-branch for contrast."""
    call_command("seed_demo_data", "--with-synthetic-school-data")
    school = DrivingSchool.objects.get(name=DEMO_MANAGED_SCHOOL_NAME)
    secondary = DrivingSchool.objects.get(name=DEMO_SECONDARY_SCHOOL_NAME)

    branches = list(Branch.objects.filter(school=school))
    assert len(branches) == 3
    assert len([branch for branch in branches if branch.is_default]) == 1
    assert Branch.objects.filter(school=secondary).count() == 1

    # Background instructors: some pinned to a single branch, some school-wide.
    background = SchoolStaffMembership.objects.filter(
        school=school,
        user__email__startswith="bg-instr-",
    )
    scoped = [
        membership
        for membership in background
        if membership.data_scope == SchoolStaffDataScope.BRANCHES
    ]
    assert scoped, "expected branch-scoped background instructors"
    assert background.exclude(data_scope=SchoolStaffDataScope.BRANCHES).exists()
    for membership in scoped:
        assert membership.branches.count() == 1

    # Curated staff keep full-school visibility: the demo exists to show a
    # populated panel, and the narrowest default would show an empty one.
    owner = SchoolStaffMembership.objects.get(school=school, user__email=OWNER_USER_EMAIL)
    assert owner.data_scope == SchoolStaffDataScope.SCHOOL

    # Every branch-scoped resource is placed, across more than one branch.
    assert not SchoolVehicle.objects.filter(school=school, branch__isnull=True).exists()
    assert not CourseEnrollment.objects.filter(school=school, branch__isnull=True).exists()
    assert not DrivingLesson.objects.filter(school=school, branch__isnull=True).exists()
    assert SchoolVehicle.objects.filter(school=school).values("branch").distinct().count() > 1
    assert DrivingLesson.objects.filter(school=school).values("branch").distinct().count() > 1

    # A pinned instructor's lessons and students live in that instructor's branch.
    pinned = scoped[0]
    home = pinned.branches.get()
    lessons = DrivingLesson.objects.filter(school=school, instructor=pinned)
    assert lessons.exists()
    assert set(lessons.values_list("branch_id", flat=True)) == {home.id}
    enrollments = CourseEnrollment.objects.filter(school=school, assigned_instructor=pinned)
    assert set(enrollments.values_list("branch_id", flat=True)) == {home.id}


def test_seed_demo_data_command_skip_offers_without_flag_is_safe(seeded_questions):
    call_command("seed_school_course_offers", reset=True)
    school_count_before = DrivingSchool.objects.count()

    call_command("seed_demo_data", "--skip-offers")

    assert DrivingSchool.objects.count() == school_count_before
    school = DrivingSchool.objects.get(name=DEMO_MANAGED_SCHOOL_NAME)
    assert not SchoolStaffMembership.objects.filter(school=school).exists()
    assert not CourseEnrollment.objects.filter(school=school).exists()
    assert not SchoolServiceOrder.objects.exists()


def test_reset_demo_users_removes_protected_staff_membership():
    """A staff membership is PROTECT-guarded, so `reset_demo_users` destroys it explicitly,
    including under `--skip-offers`, which skips the school teardown.
    """
    school = DrivingSchool.objects.create(name="OSK Reset", city="Toruń")
    user = create_user(INSTRUCTOR_USER_EMAIL, "Adam", "Instruktor")
    create_membership(user, school, {})

    reset_demo_users()

    assert not get_user_model().objects.filter(email=INSTRUCTOR_USER_EMAIL).exists()
    assert not SchoolStaffMembership.objects.filter(school=school).exists()


def test_full_seed_background_layer_is_deterministic():
    users = create_users()
    now = timezone.now()

    seed_demo_schools(users, now)
    school = get_managed_school()

    def background_signature():
        return sorted(
            (
                lesson.enrollment.user.email,
                lesson.starts_at.isoformat(),
                lesson.instructor.user.email,
                lesson.vehicle.registration_number,
                lesson.status,
            )
            for lesson in DrivingLesson.objects.select_related(
                "enrollment__user",
                "instructor__user",
                "vehicle",
            ).filter(
                school=school,
                enrollment__user__email__startswith="bg-student-",
            )
        )

    first = background_signature()

    create_demo_school_data(
        student=users["student"],
        enrolled=users["enrolled"],
        paperwork=users["paperwork"],
        exam_ready=users["exam_ready"],
        failed_exam=users["failed_exam"],
        passed=users["passed"],
        owner=users["owner"],
        manager=users["manager"],
        instructor=users["instructor"],
        instructor_two_schools=users["instructor_two_schools"],
        support=users["support"],
        candidate=users["candidate"],
        now=now,
    )

    assert background_signature() == first


def test_demo_school_data_seeds_a_read_thread_on_the_demo_students_running_course():
    """The keyboard-semantics spec needs a thread with messages, and a
    second run must not double it."""
    users = create_users()
    now = timezone.now()

    seed_demo_schools(users, now)
    create_demo_school_data_for(users, now)

    enrollment = CourseEnrollment.objects.get(
        user__email=DEMO_USER_EMAIL,
        status=CourseEnrollmentStatus.ACTIVE,
    )
    messages = list(enrollment.chat_messages.select_related("sender"))
    assert [message.sender.email for message in messages] == [
        INSTRUCTOR_USER_EMAIL,
        DEMO_USER_EMAIL,
    ]
    assert messages[0].created_at < messages[1].created_at < now
    assert CourseChatMessage.objects.filter(enrollment__school=enrollment.school).count() == 2

    read_states = {
        state.user.email: state.last_read_at
        for state in enrollment.chat_read_states.select_related("user")
    }
    assert read_states == {
        INSTRUCTOR_USER_EMAIL: messages[1].created_at,
        DEMO_USER_EMAIL: messages[1].created_at,
    }


def test_demo_school_data_seeds_a_fresh_school_with_an_owner_and_nothing_else(seeded_questions):
    """The empty-state spec needs one owner whose every list is empty."""
    call_command("seed_demo_data", "--with-synthetic-school-data")

    school = DrivingSchool.objects.get(slug=DEMO_FRESH_SCHOOL_SLUG)
    assert school.is_active is True
    assert Branch.objects.filter(school=school).count() == 1
    owner = SchoolStaffMembership.objects.get(school=school, user__email=FRESH_OWNER_USER_EMAIL)
    assert owner.status == SchoolStaffMembershipStatus.ACTIVE
    assert owner.permissions["canViewDocuments"] is True
    assert owner.permissions["canViewLessons"] is True
    assert owner.user.check_password(DEMO_PASSWORD)
    assert SchoolStaffMembership.objects.filter(school=school).count() == 1

    assert not CourseEnrollment.objects.filter(school=school).exists()
    assert not DrivingLesson.objects.filter(school=school).exists()
    assert not SchoolReview.objects.filter(school=school).exists()
    # No offer on purpose: the public search lists only schools with an active
    # offer, so the fresh school stays out of the real Warsaw results.
    assert not SchoolCourseOffer.objects.filter(school=school).exists()

    # Both registered under the school scenario, the school first, so the
    # selective reset deletes the membership before the school it protects.
    scenario_key = f"demo:school:{DEMO_MANAGED_SCHOOL_SLUG}"
    registered = [(type(obj).__name__, obj.pk) for obj in iter_scenario_objects(scenario_key)]
    assert registered.index(("DrivingSchool", school.pk)) < registered.index(
        ("SchoolStaffMembership", owner.pk)
    )

    # A plain seed leaves the real schools only: the fresh school and its
    # account go with it, and the next flagged run recreates both from scratch.
    call_command("seed_demo_data")
    assert not DrivingSchool.objects.filter(slug=DEMO_FRESH_SCHOOL_SLUG).exists()
    assert not get_user_model().objects.filter(email=FRESH_OWNER_USER_EMAIL).exists()


def _record_a_lesson_in_the_fresh_school():
    school = DrivingSchool.objects.get(slug=DEMO_FRESH_SCHOOL_SLUG)
    branch = Branch.objects.get(school=school)
    owner = SchoolStaffMembership.objects.get(school=school, user__email=FRESH_OWNER_USER_EMAIL)
    learner = get_user_model().objects.create_user(
        email=f"fresh-learner-{school.pk}@{DEMO_EMAIL_DOMAIN}", password=DEMO_PASSWORD
    )
    vehicle = create_vehicle(school, get_category(), branch=branch)
    enrollment = create_enrollment(
        user=learner, school=school, branch=branch, started_at=timezone.localdate()
    )
    lesson = create_driving_lesson(
        enrollment=enrollment,
        school=school,
        branch=branch,
        vehicle=vehicle,
        category=get_category(),
        instructor=owner,
        starts_at=timezone.now() - timedelta(days=1),
    )
    # One audit event per anchor the log allows: the lesson and the course card.
    for anchor in ({"lesson": lesson}, {"enrollment": enrollment}):
        LessonDocumentationAuditLog.objects.create(
            school=school,
            membership=owner,
            actor=owner.user,
            action=LessonDocumentationAuditAction.VIEWED,
            **anchor,
        )
    return school


@pytest.mark.parametrize("reset_flags", [[], ["--reset-demo-school-data"]], ids=["seed", "reset"])
def test_a_reseed_clears_what_people_recorded_in_the_fresh_school(seeded_questions, reset_flags):
    """Anyone may work in the fresh school between seeds, and both resets still remove it whole."""
    call_command("seed_demo_data", "--with-synthetic-school-data")
    school = _record_a_lesson_in_the_fresh_school()

    call_command("seed_demo_data", *reset_flags)

    assert not DrivingSchool.objects.filter(pk=school.pk).exists()
    assert not CourseEnrollment.objects.filter(school_id=school.pk).exists()
    assert not SchoolVehicle.objects.filter(school_id=school.pk).exists()
    assert not LessonDocumentationAuditLog.objects.filter(school_id=school.pk).exists()


def test_the_demo_school_closed_more_courses_than_one_export_download_takes(seeded_questions):
    """The export screen needs a selection it refuses, and the register a year of its own."""
    call_command("seed_demo_data", "--with-synthetic-school-data")

    school = get_managed_school()
    archived = CourseEnrollment.objects.filter(
        school=school, user__email__startswith=BACKGROUND_ARCHIVED_EMAIL_PREFIX
    )
    assert archived.count() == BACKGROUND_ARCHIVED_COURSE_COUNT
    assert archived.filter(closed_at__isnull=False).count() == BACKGROUND_ARCHIVED_COURSE_COUNT
    assert archived.count() > MAX_COURSES_PER_DOWNLOAD
    # Paid in full, so the archive never reads as arrears.
    for enrollment in archived:
        paid = CoursePayment.objects.filter(
            enrollment=enrollment, status=CoursePaymentStatus.SUCCEEDED
        )
        assert sum(payment.amount for payment in paid) == enrollment.total_price

    archived_years = {enrollment.started_at.year for enrollment in archived}
    others = CourseEnrollment.objects.filter(school=school).exclude(pk__in=archived)
    assert not others.filter(started_at__year__in=archived_years).exists()
    # The frozen numbers are the ones the register would count live.
    for year in archived_years:
        ordinals = list(
            archived.filter(started_at__year=year)
            .order_by("started_at")
            .values_list("closed_ordinal", flat=True)
        )
        assert ordinals == list(range(1, len(ordinals) + 1))


def test_a_fresh_seed_puts_no_lesson_after_its_course_closed(seeded_questions):
    """A closed course refuses new lessons, so the seed cannot show one either."""
    call_command("seed_demo_data", "--with-synthetic-school-data")

    closed_courses = CourseEnrollment.objects.filter(closed_at__isnull=False)
    assert closed_courses.exists()
    late = DrivingLesson.objects.filter(
        enrollment__closed_at__isnull=False,
        starts_at__gt=F("enrollment__closed_at"),
    )
    assert list(late.values_list("enrollment__course_label", "starts_at")) == []


@pytest.mark.parametrize("driver_zone_enabled", [False, True], ids=["off", "on"])
def test_demo_notifications_lead_into_the_driver_zone_only_while_it_is_on(
    settings, driver_zone_enabled
):
    settings.FEATURE_DRIVER_ZONE = driver_zone_enabled
    users = create_users()

    seed_demo_schools(users, timezone.now())

    leads_into_driver_zone = UserNotification.objects.filter(
        action_url__startswith="/strefa-kierowcy"
    )
    assert leads_into_driver_zone.exists() is driver_zone_enabled


def test_the_scenario_keeps_one_story_per_course(seeded_questions):
    """Two screens of the demo never contradict each other about the same course."""
    call_command("seed_demo_data", "--with-synthetic-school-data")
    student = get_user_model().objects.get(email=DEMO_USER_EMAIL)

    # The school opened theory for the course, and "/teoria" ends where the panel says.
    school_grant = PaymentEntitlement.objects.get(
        user=student,
        code=THEORY_ACCESS_ENTITLEMENT,
        grant_source=PaymentEntitlementGrantSource.SCHOOL,
    )
    assert get_theory_access_status(student)["theoryAccessExpiresAt"] == school_grant.expires_at

    # Closed as "gave up after the theory part": a few lessons and no practical exam.
    interrupted = CourseEnrollment.objects.get(
        user=student,
        closure_reason=CourseClosureReason.INTERRUPTED,
    )
    assert interrupted.practice_done <= 4
    driven = sum(
        (lesson.ends_at - lesson.starts_at).total_seconds()
        for lesson in interrupted.driving_lessons.filter(status=DrivingLessonStatus.COMPLETED)
    )
    assert driven <= 4 * 3600
    assert not CourseExam.objects.filter(
        enrollment=interrupted,
        type=CourseExamType.PRACTICAL,
    ).exists()
