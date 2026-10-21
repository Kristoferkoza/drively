from datetime import timedelta

from django.conf import settings
from django.db.models import Max

from apps.common.panel_urls import (
    school_announcements_url,
    school_staff_requests_url,
    school_student_documents_url,
    school_upcoming_lessons_url,
    student_course_lessons_url,
    student_course_url,
)
from apps.driver_zone.services.legal_update_subscriptions import (
    LEGAL_UPDATE_SUBSCRIPTION_ACTION_BASE_URL,
)
from apps.driver_zone.services.notifications import DRIVER_ZONE_HUB_URL
from apps.driver_zone.services.reminders import DRIVER_ZONE_REMINDER_ACTION_URL
from apps.schools.services.join_request_notifications import WORK_SCHOOL_PICKER_URL
from apps.users.models import (
    UserNotification,
    UserNotificationDelivery,
    UserNotificationDeliveryChannel,
    UserNotificationDeliveryStatus,
    UserNotificationPriority,
    UserNotificationStatus,
    UserNotificationType,
)

from .registry import register


def latest_notification_id() -> int:
    """Return the highest existing notification id, or 0 when there are none."""
    return UserNotification.objects.aggregate(Max("id"))["id__max"] or 0


def register_notifications_created_since(*, scenario_key: str, since_id: int) -> None:
    """Register notifications that domain services emitted during seeding.

    Domain services emit notifications as a side effect and no seed module owns them, so without this pass a data reset leaves them on the demo accounts it keeps; re-registering a row is an upsert.
    """
    if not scenario_key:
        return

    for notification in UserNotification.objects.filter(id__gt=since_id).prefetch_related(
        "deliveries"
    ):
        register(scenario_key, notification)
        for delivery in notification.deliveries.all():
            register(scenario_key, delivery)


def create_demo_notifications(
    *,
    student,
    enrolled,
    paperwork,
    passed,
    manager,
    instructor,
    support,
    candidate,
    school,
    enrollments,
    now,
    scenario_key="",
):
    # The links come from the builders the product's own notifications use, so a
    # demo notification lands where a real one would.
    student_course = enrollments["student_b"]
    notifications = [
        {
            "user": student,
            "type": UserNotificationType.LESSON_REMINDER,
            "title": "Nadchodząca jazda praktyczna",
            "message": f"Twoja kolejna jazda w {school.name} rozpocznie się za 3 dni.",
            "status": UserNotificationStatus.INFO,
            "priority": UserNotificationPriority.MEDIUM,
            "school_name": school.name,
            "action_url": student_course_lessons_url(student_course),
            "action_label": "Zobacz kurs",
            "created_at": now - timedelta(hours=3),
            "read_at": None,
        },
        {
            "user": student,
            "type": UserNotificationType.LESSON_PROPOSED,
            "title": "Nowa propozycja terminu jazdy",
            "message": (
                f"{school.name} proponuje jazdę za 2 dni o 18:00. "
                "Potwierdź termin najpóźniej 24 godziny przed startem."
            ),
            "status": UserNotificationStatus.INFO,
            "priority": UserNotificationPriority.HIGH,
            "school_name": school.name,
            "action_url": student_course_url(student_course),
            "action_label": "Odpowiedz na propozycję",
            "created_at": now - timedelta(minutes=30),
            "read_at": None,
        },
        {
            "user": student,
            "type": UserNotificationType.ANNOUNCEMENT,
            "title": "Nowe ogłoszenie szkoły",
            "message": f"Nowe ogłoszenie w {school.name}: zmiana godzin pracy biura.",
            "status": UserNotificationStatus.SUCCESS,
            "priority": UserNotificationPriority.LOW,
            "school_name": school.name,
            "action_url": school_announcements_url(school),
            "action_label": "Przejdź do ogłoszeń",
            "created_at": now - timedelta(days=1),
            "read_at": now - timedelta(hours=12),
        },
        {
            "user": enrolled,
            "type": UserNotificationType.PAYMENT_DUE,
            "title": "Płatność wymaga uwagi",
            "message": f"Nie udało się zaksięgować płatności za kurs B w {school.name}.",
            "status": UserNotificationStatus.WARNING,
            "priority": UserNotificationPriority.HIGH,
            "school_name": school.name,
            "action_url": student_course_url(enrollments["enrolled_b"]),
            "action_label": "Sprawdź kurs",
            "created_at": now - timedelta(hours=8),
            "read_at": None,
        },
        {
            "user": paperwork,
            "type": UserNotificationType.INSTRUCTOR_PROPOSAL,
            "title": "Propozycja innego instruktora",
            "message": (
                f"Szkoła {school.name} proponuje zmianę instruktora, żeby szybciej "
                "rozpocząć jazdy praktyczne."
            ),
            "status": UserNotificationStatus.INFO,
            "priority": UserNotificationPriority.HIGH,
            "school_name": school.name,
            "action_url": student_course_url(enrollments["paperwork_b"]),
            "action_label": "Odpowiedz na propozycję",
            "created_at": now - timedelta(hours=6),
            "read_at": None,
        },
        {
            "user": manager,
            "type": UserNotificationType.NEW_STUDENT_ASSIGNED,
            "title": "Nowe zgłoszenia pracowników",
            "message": f"W panelu {school.name} czekają zgłoszenia kandydatów do zespołu.",
            "status": UserNotificationStatus.INFO,
            "priority": UserNotificationPriority.MEDIUM,
            "school_name": school.name,
            "action_url": school_staff_requests_url(school),
            "action_label": "Sprawdź zgłoszenia",
            "created_at": now - timedelta(minutes=45),
            "read_at": None,
        },
        {
            "user": instructor,
            "type": UserNotificationType.LESSON_CONFIRMED,
            "title": "Potwierdzono jazdę z kursantem",
            "message": f"Jazda jest w kalendarzu. Kursant: {student.get_full_name()}.",
            "status": UserNotificationStatus.SUCCESS,
            "priority": UserNotificationPriority.MEDIUM,
            "school_name": school.name,
            "action_url": school_upcoming_lessons_url(school),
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
            "school_name": school.name,
            "action_url": school_student_documents_url(school),
            "action_label": "Otwórz dokumenty",
            "created_at": now - timedelta(days=3),
            "read_at": None,
        },
        {
            "user": student,
            "type": UserNotificationType.DRIVER_ZONE_SUBMISSION,
            "title": "Materiał w Strefie kierowcy opublikowany",
            "message": (
                "Twój poradnik o przygotowaniu do egzaminu jest już widoczny dla kursantów."
            ),
            "status": UserNotificationStatus.SUCCESS,
            "priority": UserNotificationPriority.MEDIUM,
            "school_name": "",
            "action_url": DRIVER_ZONE_HUB_URL,
            "action_label": "Zobacz zgłoszenia",
            "created_at": now - timedelta(hours=7),
            "read_at": None,
        },
        {
            "user": enrolled,
            "type": UserNotificationType.DRIVER_ZONE_JOB_ALERT,
            "title": "Nowe oferty pracy w Strefie kierowcy",
            "message": ("Znaleźliśmy 2 nowe oferty pracy pasujące do alertu „Kat. B w Warszawie”."),
            "status": UserNotificationStatus.INFO,
            "priority": UserNotificationPriority.MEDIUM,
            "school_name": "",
            "action_url": DRIVER_ZONE_HUB_URL,
            "action_label": "Zobacz oferty",
            "created_at": now - timedelta(hours=4),
            "read_at": None,
        },
        {
            "user": passed,
            "type": UserNotificationType.DRIVER_ZONE_LEGAL_UPDATE,
            "title": "Ważna zmiana prawna w Strefie kierowcy",
            "message": (
                "W Strefie kierowcy pojawił się ważny alert dotyczący egzaminu praktycznego kat. B."
            ),
            "status": UserNotificationStatus.WARNING,
            "priority": UserNotificationPriority.HIGH,
            "school_name": "",
            "action_url": f"{LEGAL_UPDATE_SUBSCRIPTION_ACTION_BASE_URL}?kategoria=B",
            "action_label": "Zobacz aktualność",
            "created_at": now - timedelta(hours=2),
            "read_at": None,
        },
        {
            "user": student,
            "type": UserNotificationType.DRIVER_ZONE_WEEKLY_DIGEST,
            "title": "Tygodniowy przegląd Strefy kierowcy",
            "message": (
                "Twój tygodniowy przegląd Strefy kierowcy zawiera: "
                "materiały edukacyjne: 3, aktualności prawne: 1, oferty pracy: 2."
            ),
            "status": UserNotificationStatus.INFO,
            "priority": UserNotificationPriority.LOW,
            "school_name": "",
            "action_url": DRIVER_ZONE_HUB_URL,
            "action_label": "Zobacz rekomendacje",
            "created_at": now - timedelta(hours=6),
            "read_at": None,
        },
        {
            "user": enrolled,
            "type": UserNotificationType.DEADLINE_REMINDER,
            "title": "Przypomnienie: OC samochodu",
            "message": "Termin „OC samochodu” wypada za 10 dni.",
            "status": UserNotificationStatus.INFO,
            "priority": UserNotificationPriority.MEDIUM,
            "school_name": "",
            "action_url": DRIVER_ZONE_REMINDER_ACTION_URL,
            "action_label": "Zobacz przypomnienia",
            "created_at": now - timedelta(hours=1),
            "read_at": None,
        },
        {
            "user": candidate,
            "type": UserNotificationType.SYSTEM,
            "title": "Zgłoszenie wysłane",
            "message": "Twoje zgłoszenie do szkoły jazdy czeka na decyzję kierownika.",
            "status": UserNotificationStatus.INFO,
            "priority": UserNotificationPriority.LOW,
            "school_name": school.name,
            "action_url": WORK_SCHOOL_PICKER_URL,
            "action_label": "Wróć do panelu",
            "created_at": now - timedelta(hours=5),
            "read_at": None,
        },
    ]

    # A notification that leads into a switched-off driver zone points at a 404.
    if not settings.FEATURE_DRIVER_ZONE:
        notifications = [
            item for item in notifications if not item["action_url"].startswith(DRIVER_ZONE_HUB_URL)
        ]

    for item in notifications:
        notification, _ = UserNotification.objects.update_or_create(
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
        delivery, _ = UserNotificationDelivery.objects.update_or_create(
            notification=notification,
            channel=UserNotificationDeliveryChannel.PLATFORM,
            defaults={
                "status": UserNotificationDeliveryStatus.DELIVERED,
                "delivered_at": item["created_at"],
            },
        )
        if scenario_key:
            register(scenario_key, notification)
            register(scenario_key, delivery)
