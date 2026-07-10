from datetime import timedelta

from apps.driver_zone.choices import (
    DriverZoneAuthorVerificationStatus,
    DriverZoneCommercialLabel,
    DriverZoneContentFreshnessStatus,
    DriverZoneCourseStage,
    DriverZoneEmployerVerificationStatus,
    DriverZoneJobContractType,
    DriverZoneLearningCategory,
    DriverZoneLegalImpactLevel,
    DriverZoneLegalUpdateScope,
    DriverZoneMaterialDifficultyLevel,
    DriverZoneMaterialPriceType,
    DriverZoneMaterialType,
    DriverZonePostKind,
    DriverZonePostStatus,
    DriverZonePreferenceTopic,
    DriverZoneReminderType,
)
from apps.driver_zone.models import (
    DriverZoneCompletedEducationalMaterial,
    DriverZoneJobAlert,
    DriverZoneLegalUpdateSubscription,
    DriverZonePost,
    DriverZonePostStatusHistory,
    DriverZoneReminder,
    DriverZoneSavedEducationalMaterial,
    DriverZoneSavedJobOffer,
    DriverZoneUserPreference,
)
from apps.driver_zone.services.material_ratings import rate_educational_material_for_user

from .driver_zone_posts import build_demo_driver_zone_posts
from .driver_zone_tags import get_demo_driver_zone_tags, remove_legacy_license_category_tags


def get_demo_driver_zone_post_expires_at(item):
    if item["kind"] != DriverZonePostKind.JOB_OFFER:
        return item.get("expires_at")

    published_at = item.get("published_at")
    if not published_at:
        return item.get("expires_at")

    return item.get("expires_at", published_at + timedelta(days=30))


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
        "checked_by_name": item.get("checked_by_name", "Redakcja Drivingo"),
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
        "price_type": item.get("price_type", DriverZoneMaterialPriceType.FREE),
        "material_difficulty_level": item.get(
            "material_difficulty_level",
            DriverZoneMaterialDifficultyLevel.BASIC,
        ),
        "estimated_learning_minutes": item.get("estimated_learning_minutes", 20),
        "learning_goal": item.get(
            "learning_goal",
            "Po przerobieniu materiału kursant wie, co powtórzyć na najbliższej jeździe i jak ocenić własne przygotowanie.",
        ),
        "practice_tasks": item.get(
            "practice_tasks",
            "Zapisz trzy najważniejsze wnioski i omów je z instruktorem podczas kolejnej jazdy.",
        ),
        "recommended_after_problem": item.get("recommended_after_problem", ""),
        "price_amount": item.get("price_amount"),
        "price_currency": item.get("price_currency", "PLN"),
        "purchase_url": item.get("purchase_url", ""),
        "is_drively_intermediated": item.get("is_drively_intermediated", False),
        "is_premium_included": item.get("is_premium_included", False),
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


def get_demo_job_offer_metadata(item, now):
    if item["kind"] != DriverZonePostKind.JOB_OFFER:
        return {}

    return {
        "employer_verification_status": item.get(
            "employer_verification_status",
            DriverZoneEmployerVerificationStatus.UNVERIFIED,
        ),
        "employer_description": item.get(
            "employer_description",
            "Pracodawca demonstracyjny używany w seedzie Drivingo do testowania ofert pracy i prezentacji filtrów w Strefie kierowcy.",
        ),
        "employer_website_url": item.get("employer_website_url", ""),
        "job_contract_type": item.get(
            "job_contract_type",
            DriverZoneJobContractType.EMPLOYMENT_CONTRACT,
        ),
        "job_benefits": item.get(
            "job_benefits",
            "Wdrożenie stanowiskowe, podstawowe narzędzia pracy i jasne zasady rozliczania tras.",
        ),
        "job_application_deadline": item.get(
            "job_application_deadline",
            (now + timedelta(days=21)).date(),
        ),
        "is_remote_recruitment": item.get("is_remote_recruitment", False),
    }


def create_demo_driver_zone_status_histories(*, posts, moderator, now):
    DriverZonePostStatusHistory.objects.filter(post__in=posts).delete()

    for post in posts:
        created_at = post.created_at or now
        DriverZonePostStatusHistory.objects.create(
            post=post,
            new_status=DriverZonePostStatus.PENDING,
            actor=post.author,
            note="Zgłoszenie trafiło do kolejki moderacji w seedzie demo.",
            created_at=created_at,
        )

        if post.status == DriverZonePostStatus.PENDING:
            continue

        DriverZonePostStatusHistory.objects.create(
            post=post,
            old_status=DriverZonePostStatus.PENDING,
            new_status=post.status,
            actor=moderator,
            note=post.moderation_note or "Decyzja redakcyjna zapisana w seedzie demo.",
            rejection_reason=post.rejection_reason,
            created_at=post.reviewed_at or now,
        )


def create_demo_driver_zone_preferences(*, users):
    demo_users = tuple(users)
    if len(demo_users) < 3:
        return

    preference_payloads = (
        (
            demo_users[0],
            {
                "city": "Warszawa",
                "course_stage": DriverZoneCourseStage.BEFORE_STATE_EXAM,
                "license_categories": ["B"],
                "topics": [
                    DriverZonePreferenceTopic.EDUCATIONAL_MATERIALS,
                    DriverZonePreferenceTopic.LEGAL_UPDATES,
                    DriverZonePreferenceTopic.EXAM_PREPARATION,
                ],
                "learning_categories": [
                    DriverZoneLearningCategory.PARKING,
                    DriverZoneLearningCategory.PRACTICAL_EXAM,
                ],
                "job_offer_types": [],
            },
        ),
        (
            demo_users[1],
            {
                "city": "Kraków",
                "course_stage": DriverZoneCourseStage.AFTER_PASSED_EXAM,
                "license_categories": ["B"],
                "topics": [
                    DriverZonePreferenceTopic.JOB_OFFERS,
                    DriverZonePreferenceTopic.AFTER_PASSING,
                ],
                "learning_categories": [DriverZoneLearningCategory.CITY_DRIVING],
                "job_offer_types": ["DELIVERY_DRIVER", "COURIER"],
                "interested_in_job_offers": True,
            },
        ),
        (
            demo_users[2],
            {
                "city": "Poznań",
                "course_stage": DriverZoneCourseStage.AFTER_PASSED_EXAM,
                "license_categories": ["C", "C+E"],
                "topics": [
                    DriverZonePreferenceTopic.DRIVER_CAREER,
                    DriverZonePreferenceTopic.JOB_OFFERS,
                    DriverZonePreferenceTopic.LEGAL_UPDATES,
                ],
                "learning_categories": [],
                "job_offer_types": ["DRIVER_CATEGORY_C", "DRIVER_CATEGORY_CE"],
                "interested_in_job_offers": True,
            },
        ),
    )

    for user, defaults in preference_payloads:
        DriverZoneUserPreference.objects.update_or_create(
            user=user,
            defaults=defaults,
        )


def create_demo_driver_zone_job_alerts(*, users):
    demo_users = tuple(users)
    if len(demo_users) < 3:
        return

    alert_payloads = (
        (
            demo_users[0],
            {
                "name": "Kat. B w Warszawie",
                "city": "Warszawa",
                "license_category": "B",
            },
        ),
        (
            demo_users[1],
            {
                "name": "Dostawy lokalne",
                "job_offer_type": "DELIVERY_DRIVER",
                "job_work_mode": "LOCAL",
            },
        ),
        (
            demo_users[2],
            {
                "name": "Praca C+E",
                "license_category": "C+E",
                "job_work_mode": "INTERNATIONAL",
            },
        ),
    )

    for user, defaults in alert_payloads:
        DriverZoneJobAlert.objects.update_or_create(
            user=user,
            name=defaults["name"],
            defaults=defaults,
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
                "note": "Przykładowy termin używany do prezentacji przypomnień kierowcy.",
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
    published_job_offers = [
        post
        for post in posts
        if post.kind == DriverZonePostKind.JOB_OFFER
        and post.status == DriverZonePostStatus.PUBLISHED
    ]
    if not published_materials and not published_job_offers:
        return

    for user, material_indexes, completed_indexes, ratings, job_indexes in (
        (demo_users[0], (0, 1, 2, 3), (0, 1), ((0, 5), (1, 4), (2, 4)), (0, 1)),
        (demo_users[1], (1, 4), (1,), ((4, 3),), (1,)),
        (demo_users[2], (2, 5, 6), (2, 5), ((2, 5), (5, 5), (6, 4)), (2, 3)),
        (demo_users[3], (0, 6), (), ((0, 4),), (0, 4)),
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
        for material_index, value in ratings:
            if material_index < len(published_materials):
                rate_educational_material_for_user(
                    user=user,
                    post=published_materials[material_index],
                    value=value,
                )
        for job_index in job_indexes:
            if job_index < len(published_job_offers):
                DriverZoneSavedJobOffer.objects.get_or_create(
                    user=user,
                    post=published_job_offers[job_index],
                )


def create_demo_driver_zone_posts(
    *,
    editorial_author,
    material_author,
    job_author,
    now,
    user_state_users=(),
):
    remove_legacy_license_category_tags()

    demo_posts = build_demo_driver_zone_posts(
        editorial_author=editorial_author,
        material_author=material_author,
        job_author=job_author,
        now=now,
    )
    created_posts = []
    for index, item in enumerate(demo_posts):
        tag_slugs = item["tags"]
        status = item.get("status", DriverZonePostStatus.PUBLISHED)
        material_metadata = get_demo_material_metadata(item)
        legal_metadata = get_demo_legal_update_metadata(item, now)
        content_freshness_metadata = get_demo_content_freshness_metadata(item, now)
        job_metadata = get_demo_job_offer_metadata(item, now)
        has_external_cta = bool(
            item.get("external_url")
            or item.get("source_url")
            or material_metadata.get("purchase_url")
            or material_metadata.get("author_url")
            or job_metadata.get("employer_website_url")
        )
        default_view_count = max(0, 240 - index * 9)
        default_cta_click_count = max(0, 48 - index * 3) if has_external_cta else 0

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
                "employer_verification_status": job_metadata.get(
                    "employer_verification_status", ""
                ),
                "employer_description": job_metadata.get("employer_description", ""),
                "employer_website_url": job_metadata.get("employer_website_url", ""),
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
                "external_url": item.get("external_url", ""),
                "contact_email": item.get("contact_email", ""),
                "contact_phone": item.get("contact_phone", ""),
                "city": item.get("city", ""),
                "license_category": item.get("license_category", ""),
                "material_type": material_metadata.get("material_type", ""),
                "learning_category": material_metadata.get("learning_category", ""),
                "course_stage": material_metadata.get("course_stage", ""),
                "price_type": material_metadata.get("price_type", ""),
                "material_difficulty_level": material_metadata.get("material_difficulty_level", ""),
                "estimated_learning_minutes": material_metadata.get("estimated_learning_minutes"),
                "learning_goal": material_metadata.get("learning_goal", ""),
                "practice_tasks": material_metadata.get("practice_tasks", ""),
                "recommended_after_problem": material_metadata.get("recommended_after_problem", ""),
                "price_amount": material_metadata.get("price_amount"),
                "price_currency": material_metadata.get("price_currency", ""),
                "purchase_url": material_metadata.get("purchase_url", ""),
                "is_drively_intermediated": material_metadata.get(
                    "is_drively_intermediated", False
                ),
                "is_premium_included": material_metadata.get("is_premium_included", False),
                "commercial_label": item.get(
                    "commercial_label",
                    (
                        DriverZoneCommercialLabel.EXTERNAL_OFFER
                        if item["kind"] == DriverZonePostKind.JOB_OFFER
                        else material_metadata.get("commercial_label", "")
                    ),
                ),
                "author_role": material_metadata.get("author_role", ""),
                "author_city": material_metadata.get("author_city", ""),
                "author_school_name": material_metadata.get("author_school_name", ""),
                "author_url": material_metadata.get("author_url", ""),
                "author_bio": material_metadata.get("author_bio", ""),
                "author_verification_status": material_metadata.get(
                    "author_verification_status", ""
                ),
                "job_offer_type": item.get("job_offer_type", ""),
                "job_contract_type": job_metadata.get("job_contract_type", ""),
                "job_requirements": item.get("job_requirements", ""),
                "job_responsibilities": item.get("job_responsibilities", ""),
                "job_work_mode": item.get("job_work_mode", ""),
                "job_work_system": item.get("job_work_system", ""),
                "job_salary": item.get("job_salary", ""),
                "job_salary_min": item.get("job_salary_min"),
                "job_salary_max": item.get("job_salary_max"),
                "job_benefits": job_metadata.get("job_benefits", ""),
                "job_application_deadline": job_metadata.get("job_application_deadline"),
                "is_remote_recruitment": job_metadata.get("is_remote_recruitment", False),
                "job_experience_level": item.get("job_experience_level", ""),
                "rating_average": item.get("rating_average", 0),
                "rating_count": item.get("rating_count", 0),
                "view_count": item.get("view_count", default_view_count),
                "cta_click_count": item.get("cta_click_count", default_cta_click_count),
                "is_featured": item.get("is_featured", False),
                "published_at": item.get("published_at"),
                "expires_at": get_demo_driver_zone_post_expires_at(item),
                "job_offer_expiry_notified_at": item.get("job_offer_expiry_notified_at"),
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
        create_demo_driver_zone_preferences(users=tuple(user_state_users))
        create_demo_driver_zone_job_alerts(users=tuple(user_state_users))
        create_demo_driver_zone_legal_update_subscriptions(
            users=tuple(user_state_users),
        )
        create_demo_driver_zone_reminders(
            users=tuple(user_state_users),
            now=now,
        )
