from __future__ import annotations

from datetime import date, timedelta
from typing import Iterable

from django.contrib.auth import get_user_model
from django.core.management import call_command
from django.core.management.base import BaseCommand, CommandError
from django.db import transaction
from django.utils import timezone

from apps.schools.constants import (
    EMPTY_WORK_PERMISSIONS,
    INSTRUCTOR_WORK_PERMISSIONS,
    MANAGER_WORK_PERMISSIONS,
)
from apps.licensing.models import LicenseCategory
from apps.schools.models import (
    CourseDocument,
    CourseDocumentStatus,
    CourseDocumentType,
    CourseEnrollment,
    CoursePayment,
    CourseRequirementStatus,
    CoursePaymentStatus,
    DrivingLesson,
    DrivingLessonStatus,
    DrivingSchool,
    SchoolAnnouncement,
    SchoolCourseExtra,
    SchoolCourseOffer,
    SchoolStaffJoinRequest,
    SchoolStaffJoinRequestStatus,
    SchoolStaffMembership,
    SchoolVehicle,
)
from apps.users.models import (
    UserNotification,
    UserNotificationPriority,
    UserNotificationStatus,
    UserNotificationType,
)

from apps.theory.constants import (
    EXAM_SESSION_BLUEPRINT,
    EXAM_TOTAL_SECONDS,
    MAX_SCORE,
    PASS_SCORE,
    TOTAL_QUESTIONS,
)
from apps.theory.models import (
    ExamAnswer,
    ExamSession,
    ExamSessionQuestion,
    ExamSessionStatus,
    Question,
    TheoryPracticeAnswer,
)
from apps.theory.services import (
    build_media_snapshot,
    build_options_snapshot,
    get_question_timing,
)

DEMO_PASSWORD = "StrongPass123!"
DEMO_USER_EMAIL = "student@drively.local"
FRESH_USER_EMAIL = "fresh@drively.local"
PERFECT_USER_EMAIL = "perfect@drively.local"
MANAGER_USER_EMAIL = "manager@drively.local"
INSTRUCTOR_USER_EMAIL = "instructor@drively.local"
SUPPORT_USER_EMAIL = "office@drively.local"
CANDIDATE_USER_EMAIL = "candidate@drively.local"
ADMIN_USER_EMAIL = "admin@drively.local"
DEMO_EMAILS = (
    DEMO_USER_EMAIL,
    FRESH_USER_EMAIL,
    PERFECT_USER_EMAIL,
    MANAGER_USER_EMAIL,
    INSTRUCTOR_USER_EMAIL,
    SUPPORT_USER_EMAIL,
    CANDIDATE_USER_EMAIL,
    ADMIN_USER_EMAIL,
)


class Command(BaseCommand):
    help = (
        "Seed local demo users and theory exam progress. "
        "Intended for development only."
    )

    def add_arguments(self, parser):
        parser.add_argument(
            "--skip-questions",
            action="store_true",
            help="Do not run seed_theory_questions before creating demo data.",
        )
        parser.add_argument(
            "--with-admin",
            action="store_true",
            help=(
                "Create a local demo admin user: "
                "admin@drively.local / StrongPass123!."
            ),
        )
        parser.add_argument(
            "--skip-offers",
            action="store_true",
            help="Do not run seed_school_course_offers before creating workflow data.",
        )

    @transaction.atomic
    def handle(self, *args, **options):
        if not options["skip_questions"]:
            call_command("seed_theory_questions")

        if not options["skip_offers"]:
            call_command("seed_school_course_offers", reset=True)

        questions = pick_demo_questions()
        if len(questions) != TOTAL_QUESTIONS:
            raise CommandError(
                f"Expected {TOTAL_QUESTIONS} demo questions, got {len(questions)}. "
                "Run seed_theory_questions first and make sure the blueprint can "
                "be satisfied."
            )

        User = get_user_model()
        User.objects.filter(email__in=DEMO_EMAILS).delete()

        now = timezone.now()
        student = create_demo_user(
            email=DEMO_USER_EMAIL,
            first_name="Jan",
            last_name="Testowy",
            birth_date=date(1997, 5, 12),
            phone="+48 500 100 200",
        )
        fresh = create_demo_user(
            email=FRESH_USER_EMAIL,
            first_name="Anna",
            last_name="Nowa",
            birth_date=date(2001, 9, 21),
            phone="+48 500 300 400",
        )
        perfect = create_demo_user(
            email=PERFECT_USER_EMAIL,
            first_name="Piotr",
            last_name="Bezbladny",
            birth_date=date(1994, 2, 8),
            phone="+48 500 500 600",
        )
        manager = create_demo_user(
            email=MANAGER_USER_EMAIL,
            first_name="Marta",
            last_name="Manager",
            birth_date=date(1988, 3, 14),
            phone="+48 501 100 200",
        )
        instructor = create_demo_user(
            email=INSTRUCTOR_USER_EMAIL,
            first_name="Adam",
            last_name="Instruktor",
            birth_date=date(1985, 7, 9),
            phone="+48 501 300 400",
        )
        support = create_demo_user(
            email=SUPPORT_USER_EMAIL,
            first_name="Olga",
            last_name="Biuro",
            birth_date=date(1992, 11, 2),
            phone="+48 501 500 600",
        )
        candidate = create_demo_user(
            email=CANDIDATE_USER_EMAIL,
            first_name="Kamil",
            last_name="Kandydat",
            birth_date=date(1996, 8, 18),
            phone="+48 501 700 800",
        )

        create_demo_school_data(
            student=student,
            fresh=fresh,
            perfect=perfect,
            manager=manager,
            instructor=instructor,
            support=support,
            candidate=candidate,
            now=now,
        )

        create_finished_attempt(
            user=student,
            questions=questions,
            started_at=now - timedelta(days=14, minutes=35),
            wrong_orders=set(range(0, TOTAL_QUESTIONS, 2)),
        )
        create_finished_attempt(
            user=student,
            questions=questions,
            started_at=now - timedelta(days=7, minutes=24),
            wrong_orders=set(range(1, TOTAL_QUESTIONS, 4)),
        )
        latest_mistake_orders = {16, 17, 18, 19, 30, 31}
        create_finished_attempt(
            user=student,
            questions=questions,
            started_at=now - timedelta(days=1, minutes=18),
            wrong_orders=latest_mistake_orders,
        )
        create_resolved_mistake_answer(
            user=student,
            question=questions[16],
            answered_at=now - timedelta(hours=2),
        )

        create_finished_attempt(
            user=perfect,
            questions=questions,
            started_at=now - timedelta(days=2, minutes=22),
            wrong_orders=set(),
        )

        if options["with_admin"]:
            User.objects.create_superuser(
                email=ADMIN_USER_EMAIL,
                password=DEMO_PASSWORD,
                first_name="Admin",
                last_name="Drively",
                birth_date=date(1990, 1, 1),
                phone="+48 500 700 800",
                data_confirmed_at=now,
                terms_accepted_at=now,
                privacy_accepted_at=now,
                email_verified_at=now,
            )

        self.stdout.write(self.style.SUCCESS("Seeded local demo data."))
        self.stdout.write("\nDemo users:")
        self.stdout.write(
            f"- {DEMO_USER_EMAIL} / {DEMO_PASSWORD} - historia egzaminów, "
            "statystyki i aktywne błędy"
        )
        self.stdout.write(
            f"- {FRESH_USER_EMAIL} / {DEMO_PASSWORD} - puste konto do testów "
            "empty state"
        )
        self.stdout.write(
            f"- {PERFECT_USER_EMAIL} / {DEMO_PASSWORD} - zdany egzamin bez "
            "aktywnych błędów"
        )
        self.stdout.write(
            f"- {MANAGER_USER_EMAIL} / {DEMO_PASSWORD} - manager szkoły z pełnym "
            "dostępem do panelu"
        )
        self.stdout.write(
            f"- {INSTRUCTOR_USER_EMAIL} / {DEMO_PASSWORD} - instruktor z lekcjami "
            "i kursantami"
        )
        self.stdout.write(
            f"- {SUPPORT_USER_EMAIL} / {DEMO_PASSWORD} - pracownik biura z "
            "ograniczonymi uprawnieniami"
        )
        self.stdout.write(
            f"- {CANDIDATE_USER_EMAIL} / {DEMO_PASSWORD} - konto z oczekującym "
            "zgłoszeniem do szkoły"
        )
        if options["with_admin"]:
            self.stdout.write(
                f"- {ADMIN_USER_EMAIL} / {DEMO_PASSWORD} - konto administratora "
                "Django"
            )
        self.stdout.write(
            "\nRun again any time to reset demo users and their progress."
        )


def create_demo_user(
    *,
    email: str,
    first_name: str,
    last_name: str,
    birth_date: date,
    phone: str,
):
    now = timezone.now()
    return get_user_model().objects.create_user(
        email=email,
        password=DEMO_PASSWORD,
        first_name=first_name,
        last_name=last_name,
        birth_date=birth_date,
        phone=phone,
        data_confirmed_at=now,
        terms_accepted_at=now,
        privacy_accepted_at=now,
        email_verified_at=now,
    )


def create_demo_school_data(
    *,
    student,
    fresh,
    perfect,
    manager,
    instructor,
    support,
    candidate,
    now,
):
    auto_start, _ = DrivingSchool.objects.update_or_create(
        name="OSK AutoStart",
        city="Kraków",
        defaults={
            "street": "ul. Karmelicka 12",
            "postal_code": "31-128",
            "phone": "+48 12 345 67 89",
            "email": "kontakt@osk-autostart.pl",
            "description": "Demo szkoła do testowania panelu pracy szkoły.",
            "opening_hours": "Pon.-Pt. 8:00-18:00, Sob. 9:00-13:00",
            "rating": "4.82",
            "review_count": 48,
            "pass_rate": 76,
            "is_registry_verified": True,
            "registry_verified_at": now,
            "is_active": True,
        },
    )
    v_max, _ = DrivingSchool.objects.update_or_create(
        name="Ośrodek Szkolenia Kierowców V-Max",
        city="Warszawa",
        defaults={
            "street": "ul. Marszałkowska 87",
            "postal_code": "00-683",
            "phone": "+48 22 456 78 90",
            "email": "biuro@osk-vmax.pl",
            "description": "Demo szkoła z pełnymi uprawnieniami managera.",
            "opening_hours": "Pon.-Pt. 7:00-20:00",
            "rating": "4.74",
            "review_count": 92,
            "pass_rate": 81,
            "is_registry_verified": True,
            "registry_verified_at": now,
            "is_active": True,
        },
    )

    offers = create_demo_course_offers(auto_start=auto_start, v_max=v_max)

    student_auto_enrollment, _ = CourseEnrollment.objects.update_or_create(
        user=student,
        school=auto_start,
        category="B",
        defaults={
            "course_offer": offers["auto_b"],
            "course_label": offers["auto_b"].display_name,
            "status": "ACTIVE",
            "instructor_name": "Adam Instruktor",
            "instructor_phone": "+48 501 300 400",
            "selected_extra_uuids": get_active_extra_uuids(offers["auto_b"], limit=1),
            "total_price": offers["auto_b"].base_price + 180,
            "started_at": date(2025, 12, 1),
            "last_lesson_at": now - timedelta(days=2, hours=3),
            "next_lesson_at": now + timedelta(days=3, hours=2),
            "theory_done": 24,
            "theory_required": 30,
            "first_aid_done": 6,
            "first_aid_required": 6,
            "practice_done": 12,
            "practice_required": 30,
        },
    )
    student_vmax_enrollment, _ = CourseEnrollment.objects.update_or_create(
        user=student,
        school=v_max,
        category="A",
        defaults={
            "course_offer": offers["vmax_a"],
            "course_label": offers["vmax_a"].display_name,
            "status": "INACTIVE",
            "instructor_name": "Marta Manager",
            "instructor_phone": "+48 501 100 200",
            "selected_extra_uuids": [],
            "total_price": offers["vmax_a"].base_price,
            "started_at": date(2025, 6, 15),
            "last_lesson_at": now - timedelta(days=70),
            "next_lesson_at": None,
            "theory_done": 30,
            "theory_required": 30,
            "first_aid_done": 6,
            "first_aid_required": 6,
            "practice_done": 30,
            "practice_required": 30,
        },
    )
    fresh_auto_enrollment, _ = CourseEnrollment.objects.update_or_create(
        user=fresh,
        school=auto_start,
        category="B",
        defaults={
            "course_offer": offers["auto_b"],
            "course_label": offers["auto_b"].display_name,
            "status": "ACTIVE",
            "instructor_name": "Adam Instruktor",
            "instructor_phone": "+48 501 300 400",
            "selected_extra_uuids": [],
            "total_price": offers["auto_b"].base_price,
            "started_at": date.today(),
            "last_lesson_at": None,
            "next_lesson_at": None,
            "theory_done": 0,
            "theory_required": 30,
            "first_aid_done": 0,
            "first_aid_required": 6,
            "practice_done": 0,
            "practice_required": 30,
        },
    )
    perfect_vmax_enrollment, _ = CourseEnrollment.objects.update_or_create(
        user=perfect,
        school=v_max,
        category="B",
        defaults={
            "course_offer": offers["vmax_b"],
            "course_label": offers["vmax_b"].display_name,
            "status": "ACTIVE",
            "instructor_name": "Marta Manager",
            "instructor_phone": "+48 501 100 200",
            "selected_extra_uuids": get_active_extra_uuids(offers["vmax_b"], limit=2),
            "total_price": offers["vmax_b"].base_price + 600,
            "started_at": date.today() - timedelta(days=21),
            "last_lesson_at": now - timedelta(days=1, hours=2),
            "next_lesson_at": now + timedelta(days=2, hours=5),
            "theory_done": 30,
            "theory_required": 30,
            "first_aid_done": 6,
            "first_aid_required": 6,
            "practice_done": 18,
            "practice_required": 30,
        },
    )

    memberships = create_demo_staff_memberships(
        student=student,
        manager=manager,
        instructor=instructor,
        support=support,
        auto_start=auto_start,
        v_max=v_max,
        now=now,
    )

    create_demo_announcements(
        auto_start=auto_start,
        v_max=v_max,
        author=manager,
        now=now,
    )
    create_demo_join_requests(candidate=candidate, perfect=perfect, auto_start=auto_start, v_max=v_max)
    create_demo_payments(
        enrollments=[
            student_auto_enrollment,
            student_vmax_enrollment,
            fresh_auto_enrollment,
            perfect_vmax_enrollment,
        ],
        now=now,
    )
    create_demo_readiness(
        student_auto_enrollment=student_auto_enrollment,
        student_vmax_enrollment=student_vmax_enrollment,
        fresh_auto_enrollment=fresh_auto_enrollment,
        perfect_vmax_enrollment=perfect_vmax_enrollment,
        manager=manager,
        now=now,
    )

    create_demo_lessons(
        student_auto_enrollment=student_auto_enrollment,
        student_vmax_enrollment=student_vmax_enrollment,
        fresh_auto_enrollment=fresh_auto_enrollment,
        perfect_vmax_enrollment=perfect_vmax_enrollment,
        student_auto_membership=memberships["student_auto"],
        student_vmax_membership=memberships["student_vmax"],
        manager_vmax_membership=memberships["manager_vmax"],
        instructor_auto_membership=memberships["instructor_auto"],
        now=now,
    )
    create_demo_notifications(
        student=student,
        fresh=fresh,
        perfect=perfect,
        manager=manager,
        instructor=instructor,
        support=support,
        candidate=candidate,
        auto_start=auto_start,
        v_max=v_max,
        now=now,
    )


def create_demo_course_offers(*, auto_start, v_max):
    category_b = LicenseCategory.objects.get(code="B")
    category_a = LicenseCategory.objects.get(code="A")
    category_c = LicenseCategory.objects.get(code="C")

    offer_specs = {
        "auto_b": {
            "school": auto_start,
            "category": category_b,
            "name": "Kurs B Standard",
            "base_price": 3900,
            "theory_hours": 30,
            "practice_hours": 30,
            "extras": [
                ("Dodatkowa godzina jazdy", "Jedna dodatkowa godzina praktyki.", 180, True),
                ("Pakiet egzaminacyjny", "Trasa próbna i powtórka manewrów.", 420, True),
            ],
        },
        "vmax_a": {
            "school": v_max,
            "category": category_a,
            "name": "Kurs A Intensywny",
            "base_price": 3800,
            "theory_hours": 30,
            "practice_hours": 20,
            "extras": [
                ("Dodatkowy plac manewrowy", "Sesja manewrów na motocyklu.", 260, True),
            ],
        },
        "vmax_b": {
            "school": v_max,
            "category": category_b,
            "name": "Kurs B Premium",
            "base_price": 4300,
            "theory_hours": 30,
            "practice_hours": 30,
            "extras": [
                ("Jazdy wieczorne", "Pakiet pięciu jazd po zmroku.", 350, True),
                ("Materiały online", "Dostęp do materiałów premium.", 250, True),
            ],
        },
        "vmax_c": {
            "school": v_max,
            "category": category_c,
            "name": "Kurs C Zawodowy",
            "base_price": 6500,
            "theory_hours": 20,
            "practice_hours": 30,
            "extras": [
                ("Jazda z ładunkiem", "Ćwiczenia z masą i gabarytami.", 650, True),
            ],
        },
    }

    offers = {}
    for key, spec in offer_specs.items():
        offer, _ = SchoolCourseOffer.objects.update_or_create(
            school=spec["school"],
            category=spec["category"],
            defaults={
                "name": spec["name"],
                "base_price": spec["base_price"],
                "theory_hours": spec["theory_hours"],
                "practice_hours": spec["practice_hours"],
                "installments_available": True,
                "is_active": True,
                "accepts_enrollments": True,
            },
        )
        for name, description, price, is_active in spec["extras"]:
            SchoolCourseExtra.objects.update_or_create(
                course_offer=offer,
                name=name,
                defaults={
                    "description": description,
                    "price": price,
                    "is_active": is_active,
                },
            )
        SchoolCourseExtra.objects.update_or_create(
            course_offer=offer,
            name="Nieaktywny dodatek demo",
            defaults={
                "description": "Archiwalny dodatek do testowania filtrowania.",
                "price": 1,
                "is_active": False,
            },
        )
        offers[key] = offer
    return offers


def get_active_extra_uuids(offer, *, limit: int) -> list[str]:
    return [
        str(extra.uuid)
        for extra in offer.extras.filter(is_active=True).order_by("name")[:limit]
    ]


def create_demo_staff_memberships(*, student, manager, instructor, support, auto_start, v_max, now):
    office_permissions = {
        **EMPTY_WORK_PERMISSIONS,
        "canViewLessons": True,
        "canViewStudents": True,
        "canViewStaff": True,
        "canViewPricing": True,
        "canViewSchoolSettings": True,
    }

    memberships = {}
    memberships["student_auto"], _ = SchoolStaffMembership.objects.update_or_create(
        user=student,
        school=auto_start,
        defaults={
            "position": "Instruktor",
            "categories": ["B"],
            "permissions": INSTRUCTOR_WORK_PERMISSIONS,
            "active_students_count": 14,
            "next_lesson_at": now + timedelta(days=1, hours=4),
            "is_active": True,
        },
    )
    memberships["student_vmax"], _ = SchoolStaffMembership.objects.update_or_create(
        user=student,
        school=v_max,
        defaults={
            "position": "Manager",
            "categories": ["A", "B", "C"],
            "permissions": MANAGER_WORK_PERMISSIONS,
            "active_students_count": 37,
            "next_lesson_at": now + timedelta(hours=6),
            "is_active": True,
        },
    )
    memberships["manager_vmax"], _ = SchoolStaffMembership.objects.update_or_create(
        user=manager,
        school=v_max,
        defaults={
            "position": "Kierownik szkoły",
            "categories": ["A", "B", "C"],
            "permissions": MANAGER_WORK_PERMISSIONS,
            "active_students_count": 42,
            "next_lesson_at": now + timedelta(days=2, hours=5),
            "is_active": True,
        },
    )
    memberships["manager_auto"], _ = SchoolStaffMembership.objects.update_or_create(
        user=manager,
        school=auto_start,
        defaults={
            "position": "Manager oddziału",
            "categories": ["B"],
            "permissions": MANAGER_WORK_PERMISSIONS,
            "active_students_count": 24,
            "next_lesson_at": now + timedelta(days=1, hours=2),
            "is_active": True,
        },
    )
    memberships["instructor_auto"], _ = SchoolStaffMembership.objects.update_or_create(
        user=instructor,
        school=auto_start,
        defaults={
            "position": "Instruktor",
            "categories": ["B"],
            "permissions": INSTRUCTOR_WORK_PERMISSIONS,
            "active_students_count": 18,
            "next_lesson_at": now + timedelta(days=1, hours=4),
            "is_active": True,
        },
    )
    memberships["support_auto"], _ = SchoolStaffMembership.objects.update_or_create(
        user=support,
        school=auto_start,
        defaults={
            "position": "Biuro obsługi kursanta",
            "categories": [],
            "permissions": office_permissions,
            "active_students_count": 0,
            "next_lesson_at": None,
            "is_active": True,
        },
    )
    return memberships


def create_demo_join_requests(*, candidate, perfect, auto_start, v_max):
    for user, school in [(candidate, auto_start), (perfect, auto_start), (candidate, v_max)]:
        SchoolStaffJoinRequest.objects.update_or_create(
            user=user,
            school=school,
            status=SchoolStaffJoinRequestStatus.PENDING,
            defaults={
                "reviewed_by": None,
                "responded_at": None,
            },
        )


def create_demo_payments(*, enrollments, now):
    for index, enrollment in enumerate(enrollments, start=1):
        amount = enrollment.total_price or 0
        status = CoursePaymentStatus.SUCCEEDED
        paid_at = now - timedelta(days=index)
        if enrollment.user.email == FRESH_USER_EMAIL:
            status = CoursePaymentStatus.FAILED
            paid_at = None

        CoursePayment.objects.update_or_create(
            provider_reference=f"DEMO-PAYMENT-{enrollment.user.email}-{enrollment.category}",
            defaults={
                "user": enrollment.user,
                "course_offer": enrollment.course_offer,
                "enrollment": enrollment,
                "amount": amount,
                "provider": "DEMO",
                "status": status,
                "failure_reason": "Płatność testowa oczekuje na ponowienie."
                if status == CoursePaymentStatus.FAILED
                else "",
                "paid_at": paid_at,
            },
        )


def create_demo_notifications(
    *,
    student,
    fresh,
    perfect,
    manager,
    instructor,
    support,
    candidate,
    auto_start,
    v_max,
    now,
):
    notifications = [
        {
            "user": student,
            "type": UserNotificationType.LESSON_REMINDER,
            "title": "Nadchodząca jazda praktyczna",
            "message": "Twoja kolejna jazda w OSK AutoStart rozpocznie się za 3 dni.",
            "status": UserNotificationStatus.INFO,
            "priority": UserNotificationPriority.MEDIUM,
            "school_name": auto_start.name,
            "action_url": "/moje-kursy",
            "action_label": "Zobacz kurs",
            "created_at": now - timedelta(hours=3),
            "read_at": None,
        },
        {
            "user": student,
            "type": UserNotificationType.ANNOUNCEMENT,
            "title": "Nowe ogłoszenie szkoły",
            "message": "OSK AutoStart opublikował informację o zmianie godzin pracy biura.",
            "status": UserNotificationStatus.SUCCESS,
            "priority": UserNotificationPriority.LOW,
            "school_name": auto_start.name,
            "action_url": f"/szkoly/{auto_start.uuid}/ogloszenia",
            "action_label": "Przejdź do ogłoszeń",
            "created_at": now - timedelta(days=1),
            "read_at": now - timedelta(hours=12),
        },
        {
            "user": fresh,
            "type": UserNotificationType.PAYMENT_DUE,
            "title": "Płatność wymaga uwagi",
            "message": "Nie udało się zaksięgować płatności za kurs B w OSK AutoStart.",
            "status": UserNotificationStatus.WARNING,
            "priority": UserNotificationPriority.HIGH,
            "school_name": auto_start.name,
            "action_url": "/moje-kursy",
            "action_label": "Sprawdź kurs",
            "created_at": now - timedelta(hours=8),
            "read_at": None,
        },
        {
            "user": manager,
            "type": UserNotificationType.NEW_STUDENT_ASSIGNED,
            "title": "Nowe zgłoszenia pracowników",
            "message": "W panelu V-Max czekają zgłoszenia kandydatów do zespołu.",
            "status": UserNotificationStatus.INFO,
            "priority": UserNotificationPriority.MEDIUM,
            "school_name": v_max.name,
            "action_url": f"/szkoly/{v_max.uuid}/pracownicy/oczekujacy",
            "action_label": "Sprawdź zgłoszenia",
            "created_at": now - timedelta(minutes=45),
            "read_at": None,
        },
        {
            "user": instructor,
            "type": UserNotificationType.LESSON_CONFIRMED,
            "title": "Potwierdzono jazdę z kursantem",
            "message": "Jazda z Janem Testowym została potwierdzona w kalendarzu.",
            "status": UserNotificationStatus.SUCCESS,
            "priority": UserNotificationPriority.MEDIUM,
            "school_name": auto_start.name,
            "action_url": f"/szkoly/{auto_start.uuid}/lekcje/nadchodzace",
            "action_label": "Zobacz lekcje",
            "created_at": now - timedelta(hours=2),
            "read_at": None,
        },
        {
            "user": support,
            "type": UserNotificationType.DOCUMENT_READY,
            "title": "Dokument kursanta gotowy",
            "message": "Zaświadczenie dla kursanta jest gotowe do weryfikacji w biurze.",
            "status": UserNotificationStatus.INFO,
            "priority": UserNotificationPriority.LOW,
            "school_name": auto_start.name,
            "action_url": f"/szkoly/{auto_start.uuid}/dokumenty",
            "action_label": "Otwórz dokumenty",
            "created_at": now - timedelta(days=3),
            "read_at": None,
        },
        {
            "user": candidate,
            "type": UserNotificationType.SYSTEM,
            "title": "Zgłoszenie wysłane",
            "message": "Twoje zgłoszenie do szkoły jazdy czeka na decyzję managera.",
            "status": UserNotificationStatus.INFO,
            "priority": UserNotificationPriority.LOW,
            "school_name": auto_start.name,
            "action_url": "/moje-kursy",
            "action_label": "Wróć do panelu",
            "created_at": now - timedelta(hours=5),
            "read_at": None,
        },
    ]

    for item in notifications:
        UserNotification.objects.update_or_create(
            user=item["user"],
            title=item["title"],
            defaults={
                "type": item["type"],
                "message": item["message"],
                "status": item["status"],
                "priority": item["priority"],
                "school_name": item["school_name"],
                "action_url": item["action_url"],
                "action_label": item["action_label"],
                "created_at": item["created_at"],
                "read_at": item["read_at"],
            },
        )


def create_demo_announcements(*, auto_start, v_max, author, now):
    demo_announcements = [
        {
            "school": auto_start,
            "title": "Zmiana godzin pracy biura w tym tygodniu",
            "content": (
                "Biuro OSK AutoStart będzie czynne od 8:00 do 17:00. "
                "W sprawach pilnych prosimy o kontakt telefoniczny."
            ),
            "pinned": True,
            "published_at": now - timedelta(days=2),
        },
        {
            "school": auto_start,
            "title": "Nowy pojazd szkoleniowy dla kategorii B",
            "content": (
                "Do floty dołączyła Toyota Yaris. Pojazd jest dostępny "
                "dla jazd dziennych od przyszłego tygodnia."
            ),
            "pinned": False,
            "published_at": now - timedelta(days=1),
        },
        {
            "school": v_max,
            "title": "Szkolenie BHP dla instruktorów V-Max",
            "content": (
                "Przypominamy o obowiązkowym szkoleniu BHP dla instruktorów. "
                "Potwierdź obecność u koordynatora do piątku."
            ),
            "pinned": True,
            "published_at": now - timedelta(days=3),
        },
    ]

    for item in demo_announcements:
        SchoolAnnouncement.objects.update_or_create(
            school=item["school"],
            title=item["title"],
            defaults={
                "content": item["content"],
                "author": author,
                "pinned": item["pinned"],
                "published_at": item["published_at"],
            },
        )


def set_demo_document(enrollment, document_type, accepted, *, verified_by, number=""):
    document, _ = CourseDocument.objects.update_or_create(
        enrollment=enrollment,
        type=document_type,
        defaults={
            "status": (
                CourseDocumentStatus.ACCEPTED
                if accepted
                else CourseDocumentStatus.MISSING
            ),
            "document_number": number,
            "verified_by": verified_by if accepted else None,
            "verified_at": timezone.now() if accepted else None,
        },
    )
    return document


def create_demo_readiness(
    *,
    student_auto_enrollment,
    student_vmax_enrollment,
    fresh_auto_enrollment,
    perfect_vmax_enrollment,
    manager,
    now,
):
    readiness_specs = [
        (
            student_auto_enrollment,
            {
                "pkk_number": "PKK-DEMO-001",
                "pkk_completed": True,
                "medical_certificate_completed": True,
                "guardian_consent_completed": False,
                "theory_completed": False,
                "theory_passed_in_word": False,
                "first_aid_completed": True,
                "internal_exam_required": True,
                "internal_theory_exam_passed": False,
                "internal_practical_exam_passed": False,
                "notes": "Kursant ma komplet dokumentów, ale musi dokończyć teorię i jazdy.",
            },
        ),
        (
            student_vmax_enrollment,
            {
                "pkk_number": "PKK-DEMO-002",
                "pkk_completed": True,
                "medical_certificate_completed": True,
                "guardian_consent_completed": False,
                "theory_completed": True,
                "theory_passed_in_word": False,
                "first_aid_completed": True,
                "internal_exam_required": True,
                "internal_theory_exam_passed": True,
                "internal_practical_exam_passed": True,
                "notes": "Historyczny kurs ukończony i gotowy do archiwizacji.",
            },
        ),
        (
            fresh_auto_enrollment,
            {
                "pkk_number": "",
                "pkk_completed": False,
                "medical_certificate_completed": False,
                "guardian_consent_completed": False,
                "theory_completed": False,
                "theory_passed_in_word": False,
                "first_aid_completed": False,
                "internal_exam_required": True,
                "internal_theory_exam_passed": False,
                "internal_practical_exam_passed": False,
                "notes": "Nowy kursant do przetestowania brakujących dokumentów.",
            },
        ),
        (
            perfect_vmax_enrollment,
            {
                "pkk_number": "PKK-DEMO-003",
                "pkk_completed": True,
                "medical_certificate_completed": True,
                "guardian_consent_completed": False,
                "theory_completed": True,
                "theory_passed_in_word": False,
                "first_aid_completed": True,
                "internal_exam_required": True,
                "internal_theory_exam_passed": True,
                "internal_practical_exam_passed": False,
                "notes": "Brakuje jeszcze egzaminu wewnętrznego praktycznego i części jazd.",
            },
        ),
    ]

    for enrollment, defaults in readiness_specs:
        CourseRequirementStatus.objects.update_or_create(
            enrollment=enrollment,
            defaults={**defaults, "updated_by": manager},
        )
        set_demo_document(
            enrollment,
            CourseDocumentType.PKK,
            defaults["pkk_completed"],
            verified_by=manager,
            number=defaults["pkk_number"],
        )
        set_demo_document(
            enrollment,
            CourseDocumentType.MEDICAL_CERTIFICATE,
            defaults["medical_certificate_completed"],
            verified_by=manager,
        )
        set_demo_document(
            enrollment,
            CourseDocumentType.GUARDIAN_CONSENT,
            defaults["guardian_consent_completed"],
            verified_by=manager,
        )



def create_demo_lessons(
    *,
    student_auto_enrollment,
    student_vmax_enrollment,
    fresh_auto_enrollment,
    perfect_vmax_enrollment,
    student_auto_membership,
    student_vmax_membership,
    manager_vmax_membership,
    instructor_auto_membership,
    now,
):
    category_b = LicenseCategory.objects.get(code="B")
    category_a = LicenseCategory.objects.get(code="A")

    auto_vehicle, _ = SchoolVehicle.objects.update_or_create(
        school=student_auto_enrollment.school,
        license_category=category_b,
        brand="Toyota",
        model="Yaris",
        defaults={"year": 2025, "is_active": True},
    )
    auto_backup_vehicle, _ = SchoolVehicle.objects.update_or_create(
        school=student_auto_enrollment.school,
        license_category=category_b,
        brand="Hyundai",
        model="i20",
        defaults={"year": 2024, "is_active": True},
    )
    vmax_vehicle, _ = SchoolVehicle.objects.update_or_create(
        school=student_vmax_enrollment.school,
        license_category=category_a,
        brand="Yamaha",
        model="MT-07",
        defaults={"year": 2024, "is_active": True},
    )
    vmax_car, _ = SchoolVehicle.objects.update_or_create(
        school=perfect_vmax_enrollment.school,
        license_category=category_b,
        brand="Kia",
        model="Ceed",
        defaults={"year": 2025, "is_active": True},
    )

    demo_lessons = [
        {
            "enrollment": student_auto_enrollment,
            "instructor": instructor_auto_membership,
            "vehicle": auto_vehicle,
            "category": category_b,
            "starts_at": now - timedelta(days=2, hours=3),
            "status": DrivingLessonStatus.COMPLETED,
            "practice_units": 2,
        },
        {
            "enrollment": student_auto_enrollment,
            "instructor": instructor_auto_membership,
            "vehicle": auto_vehicle,
            "category": category_b,
            "starts_at": now + timedelta(days=3, hours=2),
            "status": DrivingLessonStatus.SCHEDULED,
            "practice_units": 2,
        },
        {
            "enrollment": fresh_auto_enrollment,
            "instructor": instructor_auto_membership,
            "vehicle": auto_backup_vehicle,
            "category": category_b,
            "starts_at": now + timedelta(days=1, hours=4),
            "status": DrivingLessonStatus.SCHEDULED,
            "practice_units": 2,
        },
        {
            "enrollment": fresh_auto_enrollment,
            "instructor": student_auto_membership,
            "vehicle": auto_backup_vehicle,
            "category": category_b,
            "starts_at": now + timedelta(days=5, hours=1),
            "status": DrivingLessonStatus.CANCELLED,
            "practice_units": 2,
            "cancellation_reason": "Kursant poprosił o zmianę terminu.",
        },
        {
            "enrollment": student_vmax_enrollment,
            "instructor": student_vmax_membership,
            "vehicle": vmax_vehicle,
            "category": category_a,
            "starts_at": now - timedelta(days=70),
            "status": DrivingLessonStatus.COMPLETED,
            "practice_units": 2,
        },
        {
            "enrollment": student_vmax_enrollment,
            "instructor": student_vmax_membership,
            "vehicle": vmax_vehicle,
            "category": category_a,
            "starts_at": now - timedelta(days=65),
            "status": DrivingLessonStatus.CANCELLED,
            "practice_units": 2,
            "cancellation_reason": "Złe warunki pogodowe.",
        },
        {
            "enrollment": perfect_vmax_enrollment,
            "instructor": manager_vmax_membership,
            "vehicle": vmax_car,
            "category": category_b,
            "starts_at": now - timedelta(days=1, hours=2),
            "status": DrivingLessonStatus.COMPLETED,
            "practice_units": 2,
        },
        {
            "enrollment": perfect_vmax_enrollment,
            "instructor": manager_vmax_membership,
            "vehicle": vmax_car,
            "category": category_b,
            "starts_at": now + timedelta(days=2, hours=5),
            "status": DrivingLessonStatus.SCHEDULED,
            "practice_units": 2,
        },
    ]

    for item in demo_lessons:
        starts_at = item["starts_at"].replace(second=0, microsecond=0)
        DrivingLesson.objects.update_or_create(
            enrollment=item["enrollment"],
            starts_at=starts_at,
            defaults={
                "school": item["enrollment"].school,
                "instructor": item["instructor"],
                "vehicle": item["vehicle"],
                "category": item["category"],
                "status": item["status"],
                "ends_at": starts_at + timedelta(minutes=90),
                "practice_units": item["practice_units"],
                "cancellation_reason": item.get("cancellation_reason", ""),
                "completed_at": starts_at + timedelta(minutes=90)
                if item["status"] == DrivingLessonStatus.COMPLETED
                else None,
            },
        )

    for enrollment in [
        student_auto_enrollment,
        student_vmax_enrollment,
        fresh_auto_enrollment,
        perfect_vmax_enrollment,
    ]:
        next_lesson = (
            enrollment.driving_lessons.filter(
                status=DrivingLessonStatus.SCHEDULED,
                starts_at__gt=now,
            )
            .order_by("starts_at")
            .first()
        )
        last_lesson = (
            enrollment.driving_lessons.filter(status=DrivingLessonStatus.COMPLETED)
            .order_by("-starts_at")
            .first()
        )
        enrollment.next_lesson_at = next_lesson.starts_at if next_lesson else None
        enrollment.last_lesson_at = last_lesson.starts_at if last_lesson else None
        enrollment.save(
            update_fields=["next_lesson_at", "last_lesson_at", "updated_at"]
        )

def pick_demo_questions() -> list[Question]:
    selected: list[Question] = []
    for entry in EXAM_SESSION_BLUEPRINT:
        questions = list(
            Question.objects.filter(
                is_active=True,
                scope=entry["scope"],
                points=entry["points"],
            )
            .prefetch_related("options")
            .order_by("external_id")[: entry["count"]]
        )
        if len(questions) < entry["count"]:
            raise CommandError(
                f"Not enough {entry['scope']} questions worth "
                f"{entry['points']} points. "
                f"Required {entry['count']}, found {len(questions)}."
            )
        selected.extend(questions)
    return selected


def create_finished_attempt(
    *,
    user,
    questions: list[Question],
    started_at,
    wrong_orders: Iterable[int],
) -> ExamSession:
    wrong_order_set = set(wrong_orders)
    finished_at = started_at + timedelta(minutes=18, seconds=30)
    session = ExamSession.objects.create(
        user=user,
        status=ExamSessionStatus.FINISHED,
        started_at=started_at,
        current_index=TOTAL_QUESTIONS,
        current_question_started_at=finished_at,
        total_questions=TOTAL_QUESTIONS,
        total_seconds=EXAM_TOTAL_SECONDS,
        pass_score=PASS_SCORE,
        max_score=MAX_SCORE,
        finished_at=finished_at,
    )

    for order, question in enumerate(questions):
        timing = get_question_timing(question.scope)
        session_question = ExamSessionQuestion.objects.create(
            session=session,
            question=question,
            order=order,
            read_seconds=timing.read_seconds,
            answer_seconds=timing.answer_seconds,
            snapshot_external_id=question.external_id,
            snapshot_scope=question.scope,
            snapshot_points=question.points,
            snapshot_text=question.text,
            snapshot_options=build_options_snapshot(question),
            snapshot_correct_answer=question.correct_answer,
            snapshot_explanation=question.explanation,
            snapshot_media=build_media_snapshot(question),
        )
        selected_answer = (
            get_wrong_answer(question)
            if order in wrong_order_set
            else question.correct_answer
        )
        is_correct = selected_answer == question.correct_answer
        ExamAnswer.objects.create(
            session=session,
            session_question=session_question,
            selected_answer=selected_answer,
            is_correct=is_correct,
            awarded_points=question.points if is_correct else 0,
            timed_out=False,
            answered_at=started_at + timedelta(seconds=35 * (order + 1)),
        )

    return session


def create_resolved_mistake_answer(*, user, question: Question, answered_at):
    TheoryPracticeAnswer.objects.create(
        user=user,
        question=question,
        selected_answer=question.correct_answer,
        is_correct=True,
        answered_at=answered_at,
    )


def get_wrong_answer(question: Question) -> str:
    for option in question.options.all():
        if option.key != question.correct_answer:
            return option.key
    raise CommandError(
        f"Question {question.external_id} does not have a wrong answer option."
    )
