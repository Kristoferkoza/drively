from datetime import timedelta

from django.db.models import Max

from apps.common.panel_urls import (
    school_announcements_url,
    school_staff_requests_url,
    school_student_documents_url,
    school_upcoming_lessons_url,
)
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

    Services such as `assign_course_instructor` and
    `create_instructor_assignment_proposal` create notifications (and their
    delivery rows) as a side effect. They belong to the synthetic school
    workflow, but no seed module owns them, so without this pass
    `--reset-demo-school-data` would leave them behind on the demo user
    accounts, which scenario cleanup deliberately keeps. Re-registering an
    already registered row is an upsert, so overlapping with
    `create_demo_notifications` is harmless.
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
    now,
    scenario_key="",
):
    notifications = [
        {
            "user": student,
            "type": UserNotificationType.LESSON_REMINDER,
            "title": "Nadchodząca jazda praktyczna",
            "message": f"Twoja kolejna jazda w {school.name} rozpocznie się za 3 dni.",
            "status": UserNotificationStatus.INFO,
            "priority": UserNotificationPriority.MEDIUM,
            "school_name": school.name,
            "action_url": "/moje-kursy",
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
            "action_url": "/moje-kursy",
            "action_label": "Podejmij decyzję",
            "created_at": now - timedelta(minutes=30),
            "read_at": None,
        },
        {
            "user": student,
            "type": UserNotificationType.ANNOUNCEMENT,
            "title": "Nowe ogłoszenie szkoły",
            "message": f"{school.name} opublikował informację o zmianie godzin pracy biura.",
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
            "action_url": "/moje-kursy",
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
            "action_url": "/moje-kursy",
            "action_label": "Podejmij decyzję",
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
            "message": "Jazda z Janem Testowym została potwierdzona w kalendarzu.",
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
            "action_url": "/strefa-kierowcy/moje-zgloszenia",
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
            "action_url": "/strefa-kierowcy/praca?miasto=Warszawa&kategoria=B",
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
            "action_url": "/strefa-kierowcy/aktualnosci?kategoria=B&alerty=1",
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
            "action_url": "/strefa-kierowcy/dla-mnie",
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
            "action_url": "/strefa-kierowcy/po-zdaniu/przypomnienia",
            "action_label": "Zobacz przypomnienia",
            "created_at": now - timedelta(hours=1),
            "read_at": None,
        },
        {
            "user": candidate,
            "type": UserNotificationType.SYSTEM,
            "title": "Zgłoszenie wysłane",
            "message": "Twoje zgłoszenie do szkoły jazdy czeka na decyzję managera.",
            "status": UserNotificationStatus.INFO,
            "priority": UserNotificationPriority.LOW,
            "school_name": school.name,
            "action_url": "/moje-kursy",
            "action_label": "Wróć do panelu",
            "created_at": now - timedelta(hours=5),
            "read_at": None,
        },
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
