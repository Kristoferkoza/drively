from datetime import timedelta

from apps.common.brand import BRAND_NAME
from apps.driver_zone.choices import (
    DriverZoneAuthorVerificationStatus,
    DriverZoneContentFreshnessStatus,
    DriverZoneCourseStage,
    DriverZoneLearningCategory,
    DriverZoneLegalImpactLevel,
    DriverZoneLegalUpdateScope,
    DriverZoneMaterialDifficultyLevel,
    DriverZoneMaterialType,
    DriverZonePostKind,
    DriverZonePostStatus,
    DriverZoneReminderType,
)
from apps.driver_zone.models import (
    DriverZoneCompletedEducationalMaterial,
    DriverZoneLegalUpdateSubscription,
    DriverZonePost,
    DriverZonePostStatusHistory,
    DriverZoneReminder,
    DriverZoneSavedEducationalMaterial,
)

from .driver_zone_posts import build_demo_driver_zone_posts
from .driver_zone_tags import get_demo_driver_zone_tags, remove_legacy_license_category_tags

# The title keys the upsert below, so a reworded title would leave the earlier run's post behind.
RENAMED_POST_TITLES = {
    "Pierwsza praca jako kierowca - dokumenty i rozmowa": (
        "Pierwsza praca jako kierowca: dokumenty i rozmowa"
    ),
    "Po zdanym egzaminie - checklista dokumentu i pierwszej jazdy": (
        "Po zdanym egzaminie: checklista dokumentu i pierwszej jazdy"
    ),
    "Pierwszy samochód świeżego kierowcy - koszty i kontrola": (
        "Pierwszy samochód początkującego kierowcy: koszty i kontrola"
    ),
    "Pierwszy samochód świeżego kierowcy: koszty i kontrola": (
        "Pierwszy samochód początkującego kierowcy: koszty i kontrola"
    ),
    "Kalkulator kosztów prawa jazdy - jak planować budżet": (
        "Kalkulator kosztów prawa jazdy: jak planować budżet"
    ),
    "Słownik świeżego kierowcy: OC, AC, SKP i CEPiK": (
        "Słownik początkującego kierowcy: OC, AC, SKP i CEPiK"
    ),
    "Checklist przed pierwszą jazdą praktyczną": "Checklista przed pierwszą jazdą praktyczną",
    "Checklist przed egzaminem teoretycznym": "Checklista przed egzaminem teoretycznym",
    "Checklist przed egzaminem praktycznym": "Checklista przed egzaminem praktycznym",
    "Jak zapisać się na egzamin w WORD bez chaosu": "Jak zapisać się na egzamin w WORD",
    "Zgłoszenie demo: mapa trudnych rond w centrum miasta": "Mapa trudnych rond w centrum miasta",
    "Demo do poprawek: poradnik jazdy po rondach": "Poradnik jazdy po rondach",
    "Archiwalne demo: przykładowy komunikat organizacyjny WORD": (
        "Komunikat WORD o godzinach obsługi kandydatów"
    ),
}


def rename_reworded_posts():
    for old_title, new_title in RENAMED_POST_TITLES.items():
        if not DriverZonePost.objects.filter(title=new_title).exists():
            DriverZonePost.objects.filter(title=old_title).update(title=new_title)


def get_demo_content_freshness_metadata(item, now):
    return {
        "content_freshness_status": item.get(
            "content_freshness_status",
            DriverZoneContentFreshnessStatus.CURRENT,
        ),
        "content_freshness_note": item.get("content_freshness_note", ""),
        "content_last_reviewed_at": item.get("content_last_reviewed_at", now),
    }


def get_demo_legal_update_metadata(item, now):
    if item["kind"] != DriverZonePostKind.LEGAL_UPDATE:
        return {}

    return {
        "legal_scope": item.get("legal_scope", DriverZoneLegalUpdateScope.NATIONAL),
        "legal_impact_level": item.get(
            "legal_impact_level",
            DriverZoneLegalImpactLevel.INFORMATIONAL,
        ),
        "effective_from": item.get("effective_from", (now - timedelta(days=1)).date()),
        "summary_for_learners": item.get(
            "summary_for_learners",
            "Sprawdź, czy dana zmiana dotyczy Twojego etapu kursu i zachowaj link do źródła przed kontaktem z urzędem albo WORD-em.",
        ),
        "summary_for_schools": item.get(
            "summary_for_schools",
            "Szkoła może wykorzystać wpis jako przypomnienie dla kursantów i instruktorów, ale powinna zweryfikować szczegóły w źródle urzędowym.",
        ),
        "summary_for_instructors": item.get(
            "summary_for_instructors",
            "Instruktor może omówić zmianę na najbliższych jazdach, zwłaszcza jeśli wpływa na przygotowanie do egzaminu.",
        ),
        "summary_for_professional_drivers": item.get(
            "summary_for_professional_drivers",
            "Jeśli zmiana dotyczy pracy zawodowej, sprawdź dodatkowe wymagania dokumentowe i terminy w źródle pierwotnym.",
        ),
        "last_verified_at": item.get("last_verified_at", now),
        "checked_by_name": item.get("checked_by_name", f"Redakcja {BRAND_NAME}"),
        "checked_by_role": item.get("checked_by_role", "Zespół redakcyjny"),
        "is_legal_alert": item.get("is_legal_alert", False),
        "legal_alert_title": item.get("legal_alert_title", ""),
        "legal_alert_summary": item.get("legal_alert_summary", ""),
        "legal_alert_expires_at": item.get("legal_alert_expires_at"),
    }


def get_demo_material_metadata(item):
    if item["kind"] != DriverZonePostKind.EDUCATIONAL_MATERIAL:
        return {}

    return {
        "material_type": item.get("material_type", DriverZoneMaterialType.ARTICLE),
        "learning_category": item.get(
            "learning_category",
            DriverZoneLearningCategory.PRACTICAL_EXAM,
        ),
        "course_stage": item.get(
            "course_stage",
            DriverZoneCourseStage.BEFORE_STATE_EXAM,
        ),
        "material_difficulty_level": item.get(
            "material_difficulty_level",
            DriverZoneMaterialDifficultyLevel.BASIC,
        ),
        "estimated_learning_minutes": item.get("estimated_learning_minutes", 20),
        "learning_goal": item.get(
            "learning_goal",
            "Po lekturze będziesz wiedzieć, co powtórzyć na najbliższej jeździe i jak ocenić własne przygotowanie.",
        ),
        "practice_tasks": item.get(
            "practice_tasks",
            "Zapisz trzy najważniejsze wnioski i omów je z instruktorem podczas kolejnej jazdy.",
        ),
        "recommended_after_problem": item.get("recommended_after_problem", ""),
        "commercial_label": item.get("commercial_label", ""),
        "author_role": item.get("author_role", "Instruktor nauki jazdy"),
        "author_city": item.get("author_city", "Warszawa"),
        "author_school_name": item.get("author_school_name", ""),
        "author_url": item.get("author_url", "https://example.com/autor/adam-instruktor"),
        "author_bio": item.get(
            "author_bio",
            "Praktyk szkolenia kierowców, który przygotowuje krótkie materiały "
            "pomagające kursantom uporządkować naukę przed jazdami i egzaminem.",
        ),
        "author_verification_status": item.get(
            "author_verification_status",
            DriverZoneAuthorVerificationStatus.VERIFIED_INSTRUCTOR,
        ),
    }


def create_demo_driver_zone_status_histories(*, posts, moderator, now):
    DriverZonePostStatusHistory.objects.filter(post__in=posts).delete()

    for post in posts:
        created_at = post.created_at or now
        DriverZonePostStatusHistory.objects.create(
            post=post,
            new_status=DriverZonePostStatus.PENDING,
            actor=post.author,
            note="Zgłoszenie trafiło do kolejki moderacji.",
            created_at=created_at,
        )

        if post.status == DriverZonePostStatus.PENDING:
            continue

        DriverZonePostStatusHistory.objects.create(
            post=post,
            old_status=DriverZonePostStatus.PENDING,
            new_status=post.status,
            actor=moderator,
            note=post.moderation_note or "Decyzja zespołu redakcyjnego.",
            rejection_reason=post.rejection_reason,
            created_at=post.reviewed_at or now,
        )


def create_demo_driver_zone_legal_update_subscriptions(*, users):
    demo_users = tuple(users)
    if len(demo_users) < 3:
        return

    subscription_payloads = (
        (
            demo_users[0],
            {
                "name": "Ważne zmiany dla kat. B",
                "license_category": "B",
                "legal_impact_level": DriverZoneLegalImpactLevel.IMPORTANT_FOR_LEARNERS,
                "important_only": True,
            },
        ),
        (
            demo_users[1],
            {
                "name": "Aktualności lokalne WORD",
                "city": "Warszawa",
                "legal_scope": DriverZoneLegalUpdateScope.LOCAL,
            },
        ),
        (
            demo_users[2],
            {
                "name": "Zmiany dla kierowców zawodowych",
                "legal_impact_level": (
                    DriverZoneLegalImpactLevel.IMPORTANT_FOR_PROFESSIONAL_DRIVERS
                ),
            },
        ),
    )

    for user, defaults in subscription_payloads:
        DriverZoneLegalUpdateSubscription.objects.update_or_create(
            user=user,
            name=defaults["name"],
            defaults=defaults,
        )


def create_demo_driver_zone_reminders(*, users, now):
    demo_users = tuple(users)
    if len(demo_users) < 3:
        return

    reminder_payloads = (
        (
            demo_users[0],
            {
                "title": "OC samochodu szkoleniowego",
                "reminder_type": DriverZoneReminderType.OC_INSURANCE,
                "due_date": (now + timedelta(days=10)).date(),
                "notify_days_before": 14,
                "repeat_interval_months": 12,
                "note": "Porównaj oferty ubezpieczycieli przed końcem polisy.",
            },
        ),
        (
            demo_users[1],
            {
                "title": "Przegląd techniczny auta",
                "reminder_type": DriverZoneReminderType.TECHNICAL_INSPECTION,
                "due_date": (now + timedelta(days=25)).date(),
                "notify_days_before": 14,
                "repeat_interval_months": 12,
                "note": "Sprawdź termin w dowodzie rejestracyjnym albo aplikacji mObywatel.",
            },
        ),
        (
            demo_users[2],
            {
                "title": "Wymiana opon na zimowe",
                "reminder_type": DriverZoneReminderType.TIRE_CHANGE,
                "due_date": (now + timedelta(days=45)).date(),
                "notify_days_before": 21,
                "repeat_interval_months": 6,
                "note": "Umów wizytę wcześniej, zanim pojawią się kolejki sezonowe.",
            },
        ),
    )

    for user, defaults in reminder_payloads:
        DriverZoneReminder.objects.update_or_create(
            user=user,
            title=defaults["title"],
            defaults=defaults,
        )


def create_demo_driver_zone_user_state(*, posts, users):
    demo_users = tuple(users)
    if len(demo_users) < 4:
        return

    published_materials = [
        post
        for post in posts
        if post.kind == DriverZonePostKind.EDUCATIONAL_MATERIAL
        and post.status == DriverZonePostStatus.PUBLISHED
    ]
    if not published_materials:
        return

    for user, material_indexes, completed_indexes in (
        (demo_users[0], (0, 1, 2, 3), (0, 1)),
        (demo_users[1], (1, 4), (1,)),
        (demo_users[2], (2, 5, 6), (2, 5)),
        (demo_users[3], (0, 6), ()),
    ):
        for material_index in material_indexes:
            if material_index < len(published_materials):
                DriverZoneSavedEducationalMaterial.objects.get_or_create(
                    user=user,
                    post=published_materials[material_index],
                )
        for material_index in completed_indexes:
            if material_index < len(published_materials):
                DriverZoneCompletedEducationalMaterial.objects.get_or_create(
                    user=user,
                    post=published_materials[material_index],
                )


def create_demo_driver_zone_posts(
    *,
    editorial_author,
    material_author,
    now,
    user_state_users=(),
):
    remove_legacy_license_category_tags()
    rename_reworded_posts()

    demo_posts = build_demo_driver_zone_posts(
        editorial_author=editorial_author,
        material_author=material_author,
        now=now,
    )
    created_posts = []
    for index, item in enumerate(demo_posts):
        tag_slugs = item["tags"]
        status = item.get("status", DriverZonePostStatus.PUBLISHED)
        material_metadata = get_demo_material_metadata(item)
        legal_metadata = get_demo_legal_update_metadata(item, now)
        content_freshness_metadata = get_demo_content_freshness_metadata(item, now)
        default_view_count = max(0, 240 - index * 9)

        post, _ = DriverZonePost.objects.update_or_create(
            title=item["title"],
            defaults={
                "kind": item["kind"],
                "status": status,
                "excerpt": item["excerpt"],
                "content": item["content"],
                "author": item["author"],
                "author_name": item["author_name"],
                "organization_name": item.get("organization_name", ""),
                "source_label": item.get("source_label", ""),
                "source_url": item.get("source_url", ""),
                "content_freshness_status": content_freshness_metadata.get(
                    "content_freshness_status"
                ),
                "content_freshness_note": content_freshness_metadata.get(
                    "content_freshness_note", ""
                ),
                "content_last_reviewed_at": content_freshness_metadata.get(
                    "content_last_reviewed_at"
                ),
                "legal_scope": legal_metadata.get("legal_scope", ""),
                "legal_impact_level": legal_metadata.get("legal_impact_level", ""),
                "effective_from": legal_metadata.get("effective_from"),
                "summary_for_learners": legal_metadata.get("summary_for_learners", ""),
                "summary_for_schools": legal_metadata.get("summary_for_schools", ""),
                "summary_for_instructors": legal_metadata.get("summary_for_instructors", ""),
                "summary_for_professional_drivers": legal_metadata.get(
                    "summary_for_professional_drivers", ""
                ),
                "last_verified_at": legal_metadata.get("last_verified_at"),
                "checked_by_name": legal_metadata.get("checked_by_name", ""),
                "checked_by_role": legal_metadata.get("checked_by_role", ""),
                "is_legal_alert": legal_metadata.get("is_legal_alert", False),
                "legal_alert_title": legal_metadata.get("legal_alert_title", ""),
                "legal_alert_summary": legal_metadata.get("legal_alert_summary", ""),
                "legal_alert_expires_at": legal_metadata.get("legal_alert_expires_at"),
                "contact_email": item.get("contact_email", ""),
                "contact_phone": item.get("contact_phone", ""),
                "city": item.get("city", ""),
                "license_category": item.get("license_category", ""),
                "material_type": material_metadata.get("material_type", ""),
                "learning_category": material_metadata.get("learning_category", ""),
                "course_stage": material_metadata.get("course_stage", ""),
                "material_difficulty_level": material_metadata.get("material_difficulty_level", ""),
                "estimated_learning_minutes": material_metadata.get("estimated_learning_minutes"),
                "learning_goal": material_metadata.get("learning_goal", ""),
                "practice_tasks": material_metadata.get("practice_tasks", ""),
                "recommended_after_problem": material_metadata.get("recommended_after_problem", ""),
                "commercial_label": item.get(
                    "commercial_label",
                    material_metadata.get("commercial_label", ""),
                ),
                "author_role": material_metadata.get("author_role", ""),
                "author_city": material_metadata.get("author_city", ""),
                "author_school_name": material_metadata.get("author_school_name", ""),
                "author_bio": material_metadata.get("author_bio", ""),
                "author_verification_status": material_metadata.get(
                    "author_verification_status", ""
                ),
                "view_count": item.get("view_count", default_view_count),
                "is_featured": item.get("is_featured", False),
                "published_at": item.get("published_at"),
                "reviewed_by": None if status == DriverZonePostStatus.PENDING else editorial_author,
                "reviewed_at": None if status == DriverZonePostStatus.PENDING else now,
                "rejection_reason": item.get("rejection_reason", ""),
                "moderation_note": item.get("moderation_note", ""),
            },
        )
        post.tags.set(get_demo_driver_zone_tags(tag_slugs))
        created_posts.append(post)

    create_demo_driver_zone_status_histories(
        posts=created_posts,
        moderator=editorial_author,
        now=now,
    )

    if user_state_users:
        create_demo_driver_zone_user_state(
            posts=created_posts,
            users=tuple(user_state_users),
        )
        create_demo_driver_zone_legal_update_subscriptions(
            users=tuple(user_state_users),
        )
        create_demo_driver_zone_reminders(
            users=tuple(user_state_users),
            now=now,
        )
