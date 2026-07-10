from datetime import timedelta

from apps.licensing.models import LicenseCategory
from apps.schools.models import (
    DrivingLesson,
    DrivingLessonStatus,
    DrivingLessonTopic,
    LessonDocumentationAuditAction,
    LessonDocumentationAuditLog,
    LessonEntryAmendment,
    LessonEntryAmendmentStatus,
    LessonOfficialEntryStatus,
    LessonSignatureMethod,
    LessonTeachingNoteVisibility,
    SchoolVehicle,
    SchoolVehicleStatus,
    VehicleTransmission,
)
from apps.schools.services.lesson_documentation import ensure_lesson_completion_documentation

from .availability import get_demo_lesson_proposal_slot_date
from .time_helpers import demo_datetime_at, demo_datetime_on_date

LESSON_ENROLLMENT_KEYS = (
    "student_b",
    "student_a",
    "enrolled_b",
    "paperwork_b",
    "exam_ready_b",
    "failed_exam_b",
    "passed_b",
)


def get_demo_lesson_proposal_start(now):
    return demo_datetime_on_date(
        get_demo_lesson_proposal_slot_date(now),
        hour=18,
    )


def pick_vehicle(*, school, category, transmission=None):
    queryset = SchoolVehicle.objects.filter(
        school=school,
        license_category=category,
        status=SchoolVehicleStatus.ACTIVE,
        is_active=True,
    )
    if transmission is not None:
        queryset = queryset.filter(transmission=transmission)
    return queryset.order_by("brand", "model", "id").first()


def lesson(
    enrollment,
    *,
    instructor,
    vehicle,
    category,
    starts_at,
    status,
    practice_units=2,
    cancellation_reason="",
    topic=DrivingLessonTopic.GENERAL,
    completion_note="",
    no_show_note="",
    start_location="",
    start_location_note="",
):
    return {
        "enrollment": enrollment,
        "instructor": instructor,
        "vehicle": vehicle,
        "category": category,
        "starts_at": starts_at,
        "status": status,
        "practice_units": practice_units,
        "cancellation_reason": cancellation_reason,
        "topic": topic,
        "completion_note": completion_note,
        "no_show_note": no_show_note,
        "start_location": start_location,
        "start_location_note": start_location_note,
    }


def create_demo_lessons(
    *,
    enrollments,
    student_membership,
    owner_membership,
    manager_membership,
    instructor_membership,
    instructor_two_schools_membership,
    now,
):
    category_b = LicenseCategory.objects.get(code="B")
    category_a = LicenseCategory.objects.get(code="A")

    school = enrollments["student_b"].school
    manual_b_vehicle = pick_vehicle(
        school=school,
        category=category_b,
        transmission=VehicleTransmission.MANUAL,
    ) or pick_vehicle(school=school, category=category_b)
    automatic_b_vehicle = (
        pick_vehicle(
            school=school,
            category=category_b,
            transmission=VehicleTransmission.AUTOMATIC,
        )
        or manual_b_vehicle
    )
    a_vehicle = pick_vehicle(school=school, category=category_a)

    demo_lessons = [
        lesson(
            enrollments["student_b"],
            instructor=instructor_membership,
            vehicle=manual_b_vehicle,
            category=category_b,
            starts_at=demo_datetime_at(now, days_offset=-2, hour=16),
            status=DrivingLessonStatus.COMPLETED,
            topic=DrivingLessonTopic.MANEUVERS,
            start_location="Plac manewrowy Drivingo, ul. Radarowa 12",
            start_location_note="Spotkanie przy bramie od strony biura.",
            completion_note=("Pierwsza jazda po placu, do powtórzenia ruszanie pod górkę."),
        ),
        lesson(
            enrollments["student_b"],
            instructor=instructor_membership,
            vehicle=manual_b_vehicle,
            category=category_b,
            starts_at=demo_datetime_at(now, days_offset=3, hour=16, minute=30),
            status=DrivingLessonStatus.SCHEDULED,
            topic=DrivingLessonTopic.CITY_TRAFFIC,
            start_location="OSK Drivingo Bemowo",
            start_location_note="Kursant czeka przy wejściu głównym.",
        ),
        lesson(
            enrollments["student_b"],
            instructor=instructor_two_schools_membership,
            vehicle=automatic_b_vehicle,
            category=category_b,
            starts_at=get_demo_lesson_proposal_start(now),
            status=DrivingLessonStatus.PROPOSED,
            topic=DrivingLessonTopic.CITY_TRAFFIC,
            start_location="Plac manewrowy AUTOWERA",
            start_location_note=("Propozycja terminu do potwierdzenia przez kursanta w demo."),
        ),
        lesson(
            enrollments["student_b"],
            instructor=owner_membership,
            vehicle=manual_b_vehicle,
            category=category_b,
            starts_at=demo_datetime_at(now, days_offset=6, hour=11),
            status=DrivingLessonStatus.SCHEDULED,
            topic=DrivingLessonTopic.PARKING,
        ),
        lesson(
            enrollments["enrolled_b"],
            instructor=instructor_membership,
            vehicle=manual_b_vehicle,
            category=category_b,
            starts_at=demo_datetime_at(now, days_offset=0, hour=10),
            status=DrivingLessonStatus.SCHEDULED,
            topic=DrivingLessonTopic.CITY_TRAFFIC,
            start_location="OSK Drivingo Bemowo",
            start_location_note="Dzisiejsza jazda instruktora widoczna na pulpicie.",
        ),
        lesson(
            enrollments["enrolled_b"],
            instructor=instructor_membership,
            vehicle=manual_b_vehicle,
            category=category_b,
            starts_at=demo_datetime_at(now, days_offset=-1, hour=15, minute=30),
            status=DrivingLessonStatus.SCHEDULED,
            topic=DrivingLessonTopic.MANEUVERS,
            start_location="Plac manewrowy Drivingo, ul. Radarowa 12",
            start_location_note=("Zaległa jazda testowa widoczna jako zadanie do rozliczenia."),
        ),
        lesson(
            enrollments["enrolled_b"],
            instructor=instructor_two_schools_membership,
            vehicle=manual_b_vehicle,
            category=category_b,
            starts_at=demo_datetime_at(now, days_offset=4, hour=13),
            status=DrivingLessonStatus.SCHEDULED,
        ),
        lesson(
            enrollments["enrolled_b"],
            instructor=student_membership,
            vehicle=manual_b_vehicle,
            category=category_b,
            starts_at=demo_datetime_at(now, days_offset=5, hour=17),
            status=DrivingLessonStatus.CANCELLED,
            cancellation_reason="Kursant poprosił o zmianę terminu.",
        ),
        lesson(
            enrollments["enrolled_b"],
            instructor=instructor_membership,
            vehicle=manual_b_vehicle,
            category=category_b,
            starts_at=demo_datetime_at(now, days_offset=-1, hour=18),
            status=DrivingLessonStatus.NO_SHOW,
            topic=DrivingLessonTopic.CITY_TRAFFIC,
            start_location="Metro Bemowo, wyjście północne",
            no_show_note="Kursant nie pojawił się na miejscu startu.",
        ),
        lesson(
            enrollments["paperwork_b"],
            instructor=instructor_two_schools_membership,
            vehicle=automatic_b_vehicle,
            category=category_b,
            starts_at=demo_datetime_at(now, days_offset=2, hour=9, minute=30),
            status=DrivingLessonStatus.CANCELLED,
            cancellation_reason="Lekcja anulowana do czasu dostarczenia PKK.",
        ),
        lesson(
            enrollments["exam_ready_b"],
            instructor=manager_membership,
            vehicle=manual_b_vehicle,
            category=category_b,
            starts_at=demo_datetime_at(now, days_offset=-8, hour=8),
            status=DrivingLessonStatus.COMPLETED,
            topic=DrivingLessonTopic.EXAM_ROUTES,
            completion_note=(
                "Trasy egzaminacyjne przejechane płynnie, kursant gotowy do egzaminu."
            ),
        ),
        lesson(
            enrollments["exam_ready_b"],
            instructor=manager_membership,
            vehicle=manual_b_vehicle,
            category=category_b,
            starts_at=demo_datetime_at(now, days_offset=-3, hour=10, minute=30),
            status=DrivingLessonStatus.COMPLETED,
        ),
        lesson(
            enrollments["exam_ready_b"],
            instructor=owner_membership,
            vehicle=manual_b_vehicle,
            category=category_b,
            starts_at=demo_datetime_at(now, days_offset=4, hour=15),
            status=DrivingLessonStatus.SCHEDULED,
        ),
        lesson(
            enrollments["exam_ready_b"],
            instructor=instructor_two_schools_membership,
            vehicle=manual_b_vehicle,
            category=category_b,
            starts_at=demo_datetime_at(now, days_offset=7, hour=16, minute=30),
            status=DrivingLessonStatus.SCHEDULED,
        ),
        lesson(
            enrollments["failed_exam_b"],
            instructor=instructor_membership,
            vehicle=manual_b_vehicle,
            category=category_b,
            starts_at=demo_datetime_at(now, days_offset=-5, hour=13, minute=30),
            status=DrivingLessonStatus.COMPLETED,
            topic=DrivingLessonTopic.INTERNAL_EXAM,
            completion_note=("Egzamin wewnętrzny niezaliczony przez błędy przy zmianie pasa."),
        ),
        lesson(
            enrollments["failed_exam_b"],
            instructor=instructor_two_schools_membership,
            vehicle=manual_b_vehicle,
            category=category_b,
            starts_at=demo_datetime_at(now, days_offset=1, hour=16),
            status=DrivingLessonStatus.SCHEDULED,
        ),
        lesson(
            enrollments["failed_exam_b"],
            instructor=instructor_membership,
            vehicle=manual_b_vehicle,
            category=category_b,
            starts_at=demo_datetime_at(now, days_offset=2, hour=10, minute=30),
            status=DrivingLessonStatus.SCHEDULED,
        ),
        lesson(
            enrollments["failed_exam_b"],
            instructor=manager_membership,
            vehicle=manual_b_vehicle,
            category=category_b,
            starts_at=demo_datetime_at(now, days_offset=9, hour=17),
            status=DrivingLessonStatus.SCHEDULED,
        ),
        lesson(
            enrollments["student_a"],
            instructor=student_membership,
            vehicle=a_vehicle,
            category=category_a,
            starts_at=demo_datetime_at(now, days_offset=-70, hour=9),
            status=DrivingLessonStatus.COMPLETED,
            topic=DrivingLessonTopic.MANEUVERS,
        ),
        lesson(
            enrollments["student_a"],
            instructor=owner_membership,
            vehicle=a_vehicle,
            category=category_a,
            starts_at=demo_datetime_at(now, days_offset=-68, hour=11),
            status=DrivingLessonStatus.COMPLETED,
        ),
        lesson(
            enrollments["student_a"],
            instructor=student_membership,
            vehicle=a_vehicle,
            category=category_a,
            starts_at=demo_datetime_at(now, days_offset=-65, hour=14),
            status=DrivingLessonStatus.CANCELLED,
            cancellation_reason="Złe warunki pogodowe.",
        ),
        lesson(
            enrollments["student_a"],
            instructor=manager_membership,
            vehicle=a_vehicle,
            category=category_a,
            starts_at=demo_datetime_at(now, days_offset=-60, hour=16, minute=30),
            status=DrivingLessonStatus.COMPLETED,
        ),
        lesson(
            enrollments["passed_b"],
            instructor=manager_membership,
            vehicle=manual_b_vehicle,
            category=category_b,
            starts_at=demo_datetime_at(now, days_offset=-50, hour=8),
            status=DrivingLessonStatus.COMPLETED,
        ),
        lesson(
            enrollments["passed_b"],
            instructor=owner_membership,
            vehicle=manual_b_vehicle,
            category=category_b,
            starts_at=demo_datetime_at(now, days_offset=-44, hour=10),
            status=DrivingLessonStatus.COMPLETED,
        ),
        lesson(
            enrollments["passed_b"],
            instructor=manager_membership,
            vehicle=manual_b_vehicle,
            category=category_b,
            starts_at=demo_datetime_at(now, days_offset=-36, hour=12, minute=30),
            status=DrivingLessonStatus.COMPLETED,
        ),
        lesson(
            enrollments["passed_b"],
            instructor=instructor_two_schools_membership,
            vehicle=manual_b_vehicle,
            category=category_b,
            starts_at=demo_datetime_at(now, days_offset=-28, hour=15),
            status=DrivingLessonStatus.COMPLETED,
        ),
        lesson(
            enrollments["passed_b"],
            instructor=manager_membership,
            vehicle=manual_b_vehicle,
            category=category_b,
            starts_at=demo_datetime_at(now, days_offset=-20, hour=17, minute=30),
            status=DrivingLessonStatus.CANCELLED,
            cancellation_reason="Kursant zdał egzamin wcześniej niż planowano.",
        ),
    ]

    for item in demo_lessons:
        starts_at = item["starts_at"].replace(second=0, microsecond=0)
        seeded_lesson, _created = DrivingLesson.objects.update_or_create(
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
                "topic": item["topic"],
                "start_location": item["start_location"],
                "start_location_note": item["start_location_note"],
                "completion_note": item["completion_note"],
                "completed_by": (
                    item["instructor"].user
                    if item["status"] == DrivingLessonStatus.COMPLETED
                    else None
                ),
                "cancellation_reason": item["cancellation_reason"],
                "no_show_note": item["no_show_note"],
                "no_show_marked_by": (
                    item["instructor"].user
                    if item["status"] == DrivingLessonStatus.NO_SHOW
                    else None
                ),
                "completed_at": (
                    starts_at + timedelta(minutes=90)
                    if item["status"] == DrivingLessonStatus.COMPLETED
                    else None
                ),
                "cancelled_at": (
                    starts_at - timedelta(hours=8)
                    if item["status"] == DrivingLessonStatus.CANCELLED
                    else None
                ),
                "no_show_marked_at": (
                    starts_at + timedelta(minutes=15)
                    if item["status"] == DrivingLessonStatus.NO_SHOW
                    else None
                ),
            },
        )
        if seeded_lesson.status == DrivingLessonStatus.COMPLETED:
            official_entry, teaching_note = ensure_lesson_completion_documentation(
                lesson=seeded_lesson,
                created_by=seeded_lesson.completed_by,
            )
            LessonDocumentationAuditLog.objects.get_or_create(
                school=seeded_lesson.school,
                lesson=seeded_lesson,
                official_entry=official_entry,
                teaching_note=teaching_note,
                actor=seeded_lesson.completed_by,
                action=LessonDocumentationAuditAction.OFFICIAL_ENTRY_UPDATED,
                defaults={
                    "membership": seeded_lesson.instructor,
                    "metadata": {
                        "fields": ["officialTopic", "kilometers"],
                        "source": "demo_seed",
                    },
                },
            )
            LessonDocumentationAuditLog.objects.get_or_create(
                school=seeded_lesson.school,
                lesson=seeded_lesson,
                official_entry=official_entry,
                teaching_note=teaching_note,
                actor=seeded_lesson.completed_by,
                action=LessonDocumentationAuditAction.TEACHING_NOTE_UPDATED,
                defaults={
                    "membership": seeded_lesson.instructor,
                    "metadata": {
                        "fields": ["tasksPerformed", "progressRating"],
                        "source": "demo_seed",
                    },
                },
            )
            if item["topic"] == DrivingLessonTopic.MANEUVERS:
                official_entry.kilometers = 8.5
                official_entry.official_topic = "Plac manewrowy: ruszanie, łuk i parkowanie."
                official_entry.updated_by = seeded_lesson.completed_by
                official_entry.instructor_signed_at = seeded_lesson.ends_at + timedelta(minutes=5)
                official_entry.instructor_signature_method = (
                    LessonSignatureMethod.SESSION_CONFIRMATION
                )
                official_entry.save(
                    update_fields=[
                        "kilometers",
                        "official_topic",
                        "instructor_signed_at",
                        "instructor_signature_method",
                        "updated_by",
                        "updated_at",
                    ]
                )
                LessonDocumentationAuditLog.objects.get_or_create(
                    school=seeded_lesson.school,
                    lesson=seeded_lesson,
                    official_entry=official_entry,
                    teaching_note=teaching_note,
                    actor=seeded_lesson.completed_by,
                    action=LessonDocumentationAuditAction.INSTRUCTOR_SIGNED,
                    defaults={
                        "membership": seeded_lesson.instructor,
                        "metadata": {
                            "signatureMethod": LessonSignatureMethod.SESSION_CONFIRMATION,
                            "source": "demo_seed",
                        },
                    },
                )
                teaching_note.tasks_performed = (
                    "Ruszanie na wzniesieniu, jazda po łuku, parkowanie prostopadłe."
                )
                teaching_note.mistakes = "Zbyt późna obserwacja prawego lusterka przy cofaniu."
                teaching_note.instructor_interventions = (
                    "Instruktor raz skorygował tor jazdy przy wjeździe na łuk."
                )
                teaching_note.progress_rating = 3
                teaching_note.next_lesson_plan = (
                    "Powtórzyć ruszanie pod górkę i obserwację lusterek."
                )
                teaching_note.updated_by = seeded_lesson.completed_by
                teaching_note.save(
                    update_fields=[
                        "tasks_performed",
                        "mistakes",
                        "instructor_interventions",
                        "progress_rating",
                        "next_lesson_plan",
                        "updated_by",
                        "updated_at",
                    ]
                )
            elif item["topic"] == DrivingLessonTopic.EXAM_ROUTES:
                official_entry.kilometers = 34.2
                official_entry.official_topic = (
                    "Trasy egzaminacyjne WORD: skrzyżowania i zmiana pasa."
                )
                official_entry.updated_by = seeded_lesson.completed_by
                official_entry.instructor_signed_at = seeded_lesson.ends_at + timedelta(minutes=5)
                official_entry.instructor_signature_method = (
                    LessonSignatureMethod.SESSION_CONFIRMATION
                )
                official_entry.student_signed_at = seeded_lesson.ends_at + timedelta(minutes=7)
                official_entry.student_signature_method = LessonSignatureMethod.PAPER
                official_entry.status = LessonOfficialEntryStatus.SIGNED
                official_entry.save(
                    update_fields=[
                        "kilometers",
                        "official_topic",
                        "instructor_signed_at",
                        "instructor_signature_method",
                        "student_signed_at",
                        "student_signature_method",
                        "status",
                        "updated_by",
                        "updated_at",
                    ]
                )
                official_entry.lock(locked_by=seeded_lesson.completed_by)
                LessonDocumentationAuditLog.objects.get_or_create(
                    school=seeded_lesson.school,
                    lesson=seeded_lesson,
                    official_entry=official_entry,
                    teaching_note=teaching_note,
                    actor=seeded_lesson.completed_by,
                    action=LessonDocumentationAuditAction.INSTRUCTOR_SIGNED,
                    defaults={
                        "membership": seeded_lesson.instructor,
                        "metadata": {
                            "signatureMethod": LessonSignatureMethod.SESSION_CONFIRMATION,
                            "source": "demo_seed",
                        },
                    },
                )
                LessonDocumentationAuditLog.objects.get_or_create(
                    school=seeded_lesson.school,
                    lesson=seeded_lesson,
                    official_entry=official_entry,
                    teaching_note=teaching_note,
                    actor=seeded_lesson.completed_by,
                    action=LessonDocumentationAuditAction.STUDENT_SIGNATURE_CONFIRMED,
                    defaults={
                        "membership": seeded_lesson.instructor,
                        "metadata": {
                            "signatureMethod": LessonSignatureMethod.PAPER,
                            "source": "demo_seed",
                        },
                    },
                )
                LessonDocumentationAuditLog.objects.get_or_create(
                    school=seeded_lesson.school,
                    lesson=seeded_lesson,
                    official_entry=official_entry,
                    teaching_note=teaching_note,
                    actor=seeded_lesson.completed_by,
                    action=LessonDocumentationAuditAction.LOCKED,
                    defaults={
                        "membership": seeded_lesson.instructor,
                        "metadata": {"source": "demo_seed"},
                    },
                )
                amendment, _created = LessonEntryAmendment.objects.get_or_create(
                    official_entry=official_entry,
                    field_name="officialTopic",
                    status="PENDING",
                    defaults={
                        "school": seeded_lesson.school,
                        "lesson": seeded_lesson,
                        "membership": seeded_lesson.instructor,
                        "requested_by": seeded_lesson.completed_by,
                        "field_label": "Temat oficjalny",
                        "old_value_hash": "d" * 64,
                        "new_value": "Trasy egzaminacyjne WORD: doprecyzowanie zakresu.",
                        "reason": "Demo: korekta po sprawdzeniu wpisu w karcie zajęć.",
                    },
                )
                LessonDocumentationAuditLog.objects.get_or_create(
                    school=seeded_lesson.school,
                    lesson=seeded_lesson,
                    official_entry=official_entry,
                    teaching_note=teaching_note,
                    actor=seeded_lesson.completed_by,
                    action=LessonDocumentationAuditAction.AMENDMENT_REQUESTED,
                    defaults={
                        "membership": seeded_lesson.instructor,
                        "metadata": {
                            "amendmentUuid": str(amendment.uuid),
                            "fieldName": "officialTopic",
                            "source": "demo_seed",
                        },
                    },
                )
                approved_amendment, _created = LessonEntryAmendment.objects.get_or_create(
                    official_entry=official_entry,
                    field_name="kilometers",
                    status=LessonEntryAmendmentStatus.APPROVED,
                    defaults={
                        "school": seeded_lesson.school,
                        "lesson": seeded_lesson,
                        "membership": seeded_lesson.instructor,
                        "requested_by": seeded_lesson.completed_by,
                        "resolved_by": seeded_lesson.completed_by,
                        "field_label": "Kilometry",
                        "old_value_hash": "e" * 64,
                        "new_value": "34.2",
                        "reason": "Demo: zatwierdzona korekta przebiegu po weryfikacji licznika.",
                        "resolution_note": "Demo: korekta zatwierdzona przez kierownika OSK.",
                        "resolved_at": seeded_lesson.completed_at,
                    },
                )
                LessonDocumentationAuditLog.objects.get_or_create(
                    school=seeded_lesson.school,
                    lesson=seeded_lesson,
                    official_entry=official_entry,
                    teaching_note=teaching_note,
                    actor=seeded_lesson.completed_by,
                    action=LessonDocumentationAuditAction.AMENDMENT_APPROVED,
                    defaults={
                        "membership": seeded_lesson.instructor,
                        "metadata": {
                            "amendmentUuid": str(approved_amendment.uuid),
                            "fieldName": "kilometers",
                            "source": "demo_seed",
                        },
                    },
                )
                LessonDocumentationAuditLog.objects.get_or_create(
                    school=seeded_lesson.school,
                    lesson=seeded_lesson,
                    official_entry=official_entry,
                    teaching_note=teaching_note,
                    actor=seeded_lesson.completed_by,
                    action=LessonDocumentationAuditAction.OFFICIAL_ENTRY_EXPORTED,
                    defaults={
                        "membership": seeded_lesson.instructor,
                        "metadata": {
                            "format": "print_payload",
                            "containsTeachingNotes": False,
                            "containsPrivateNotes": False,
                            "amendmentCount": 2,
                            "source": "demo_seed",
                        },
                    },
                )
                teaching_note.visibility = LessonTeachingNoteVisibility.STAFF_ONLY
                teaching_note.tasks_performed = (
                    "Trasa egzaminacyjna, zawracanie, parkowanie równoległe, jazda w korku."
                )
                teaching_note.progress_rating = 5
                teaching_note.next_lesson_plan = "Egzamin wewnętrzny i powtórka znaków poziomych."
                teaching_note.updated_by = seeded_lesson.completed_by
                teaching_note.save(
                    update_fields=[
                        "visibility",
                        "tasks_performed",
                        "progress_rating",
                        "next_lesson_plan",
                        "updated_by",
                        "updated_at",
                    ]
                )

    for enrollment_key in LESSON_ENROLLMENT_KEYS:
        enrollment = enrollments[enrollment_key]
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
        enrollment.save(update_fields=["next_lesson_at", "last_lesson_at", "updated_at"])
