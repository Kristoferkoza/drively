from __future__ import annotations

from datetime import date, timedelta
from typing import Iterable

from django.contrib.auth import get_user_model
from django.core.management import call_command
from django.core.management.base import BaseCommand, CommandError
from django.db import transaction
from django.utils import timezone

from apps.schools.constants import INSTRUCTOR_WORK_PERMISSIONS, MANAGER_WORK_PERMISSIONS
from apps.licensing.models import LicenseCategory
from apps.schools.models import (
    CourseEnrollment,
    DrivingLesson,
    DrivingLessonStatus,
    DrivingSchool,
    SchoolAnnouncement,
    SchoolStaffMembership,
    SchoolVehicle,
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
ADMIN_USER_EMAIL = "admin@drively.local"
DEMO_EMAILS = (DEMO_USER_EMAIL, FRESH_USER_EMAIL, PERFECT_USER_EMAIL, ADMIN_USER_EMAIL)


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

    @transaction.atomic
    def handle(self, *args, **options):
        if not options["skip_questions"]:
            call_command("seed_theory_questions")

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

        create_demo_school_data(student=student, fresh=fresh, now=now)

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


def create_demo_school_data(*, student, fresh, now):
    auto_start, _ = DrivingSchool.objects.update_or_create(
        name="OSK AutoStart",
        city="Kraków",
        defaults={
            "street": "ul. Karmelicka 12",
            "postal_code": "31-128",
            "phone": "+48 12 345 67 89",
            "email": "kontakt@osk-autostart.pl",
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
            "is_active": True,
        },
    )

    student_auto_enrollment, _ = CourseEnrollment.objects.update_or_create(
        user=student,
        school=auto_start,
        category="B",
        defaults={
            "course_label": "Standardowy",
            "status": "ACTIVE",
            "instructor_name": "Adam Nowak",
            "instructor_phone": "+48 987 654 321",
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
            "course_label": "Przyspieszony",
            "status": "INACTIVE",
            "instructor_name": "Katarzyna Wiśniewska",
            "instructor_phone": "",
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
            "course_label": "Standardowy",
            "status": "ACTIVE",
            "instructor_name": "",
            "instructor_phone": "",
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

    student_auto_membership, _ = SchoolStaffMembership.objects.update_or_create(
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
    student_vmax_membership, _ = SchoolStaffMembership.objects.update_or_create(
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

    create_demo_announcements(
        auto_start=auto_start,
        v_max=v_max,
        author=student,
        now=now,
    )

    create_demo_lessons(
        student_auto_enrollment=student_auto_enrollment,
        student_vmax_enrollment=student_vmax_enrollment,
        fresh_auto_enrollment=fresh_auto_enrollment,
        student_auto_membership=student_auto_membership,
        student_vmax_membership=student_vmax_membership,
        now=now,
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


def create_demo_lessons(
    *,
    student_auto_enrollment,
    student_vmax_enrollment,
    fresh_auto_enrollment,
    student_auto_membership,
    student_vmax_membership,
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
    vmax_vehicle, _ = SchoolVehicle.objects.update_or_create(
        school=student_vmax_enrollment.school,
        license_category=category_a,
        brand="Yamaha",
        model="MT-07",
        defaults={"year": 2024, "is_active": True},
    )

    demo_lessons = [
        {
            "enrollment": student_auto_enrollment,
            "instructor": student_auto_membership,
            "vehicle": auto_vehicle,
            "category": category_b,
            "starts_at": now - timedelta(days=2, hours=3),
            "status": DrivingLessonStatus.COMPLETED,
            "practice_units": 2,
        },
        {
            "enrollment": student_auto_enrollment,
            "instructor": student_auto_membership,
            "vehicle": auto_vehicle,
            "category": category_b,
            "starts_at": now + timedelta(days=3, hours=2),
            "status": DrivingLessonStatus.SCHEDULED,
            "practice_units": 2,
        },
        {
            "enrollment": fresh_auto_enrollment,
            "instructor": student_auto_membership,
            "vehicle": auto_vehicle,
            "category": category_b,
            "starts_at": now + timedelta(days=1, hours=4),
            "status": DrivingLessonStatus.SCHEDULED,
            "practice_units": 2,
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
                "completed_at": starts_at + timedelta(minutes=90)
                if item["status"] == DrivingLessonStatus.COMPLETED
                else None,
            },
        )

    for enrollment in [
        student_auto_enrollment,
        student_vmax_enrollment,
        fresh_auto_enrollment,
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
