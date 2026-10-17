from django.core.management import call_command
from django.core.management.base import CommandError
from django.db import transaction
from django.utils import timezone

from apps.common.db_scope import global_scope
from apps.payments.catalog_sync import sync_payment_catalog
from apps.theory.constants import TOTAL_QUESTIONS
from apps.theory.models import Question
from apps.users.models import UserNotification, UserNotificationType

from .driver_zone import create_demo_driver_zone_posts
from .driver_zone_exam_mistakes import create_demo_driver_zone_exam_mistakes
from .driver_zone_glossary import create_demo_driver_zone_glossary_terms
from .fresh_school import reset_demo_fresh_school
from .output import write_demo_seed_summary
from .payment_promotions import create_demo_promotion_codes
from .payment_showcase import create_demo_payment_showcase
from .presentation import DEFAULT_PRESENTATION_PROFILE
from .presentation_school import ensure_presentation_school
from .school_service_showcase import create_demo_standalone_school_service_purchase
from .schools import (
    DEMO_MANAGED_SCHOOL_SLUG,
    create_demo_school_data,
    get_demo_course_offers,
    get_demo_managed_school,
)
from .synthetic_reviews import create_demo_synthetic_reviews
from .theory import create_demo_theory_progress, pick_demo_questions
from .time_helpers import demo_datetime_at
from .users import create_demo_admin_user, create_demo_users, reset_demo_users

CATALOG_MISSING_MESSAGE = (
    "The official theory question catalog is not imported, so demo exam attempts "
    "cannot be built and this seed would leave a database with schools and no "
    "accounts to log in as.\n"
    "Import it first:\n"
    "    python manage.py import_theory_questions <katalog>.xlsx --release-version <RRRR-MM>\n"
    "The XLSX is official content and deliberately not part of this repository. "
    "See docs/development/theory-question-import.md for where it comes from and "
    "how media is handled."
)


def assert_demo_questions_available():
    """Read-only precondition: can this seed build its exam attempts at all.

    Returns the questions so the caller does not pick them twice, and raises before anything is written: an aborted seed leaves an untouched database.
    """

    if not Question.objects.filter(is_active=True).exists():
        raise CommandError(CATALOG_MISSING_MESSAGE)

    questions = pick_demo_questions()
    if len(questions) != TOTAL_QUESTIONS:
        raise CommandError(
            f"Expected {TOTAL_QUESTIONS} demo questions, got {len(questions)}. "
            "The theory catalog is imported but does not satisfy the exam "
            "blueprint. Reimport the full official catalog rather than a single "
            "license category."
        )
    return questions


# The seed builds several schools in one transaction, which is exactly the shape
# a tenant scope forbids, so it says so.
@transaction.atomic
@global_scope()
def seed_demo_data(
    *,
    skip_offers: bool,
    with_admin: bool,
    with_synthetic_school_data: bool,
    with_synthetic_reviews: bool = False,
    demo_school_slug: str | None = None,
    profile: dict = DEFAULT_PRESENTATION_PROFILE,
):
    # The profile names the school unless the caller points the scenario at a
    # different one, which is what --demo-school is for.
    demo_school_slug = demo_school_slug or profile["school"]["key"]
    # Checked before the first write: picking the questions only reads, and
    # second it left a database that looks seeded with nobody to log in as.
    questions = assert_demo_questions_available()

    if not skip_offers:
        call_command("seed_school_course_offers", reset=True)

    # A presentation school is not part of the public dataset, so the offers
    # command above does not build it. It is upserted here, after the reset that
    # would otherwise sweep it.
    if profile is not DEFAULT_PRESENTATION_PROFILE:
        ensure_presentation_school(profile)

    reset_demo_users()
    reset_demo_fresh_school()
    sync_payment_catalog()
    now = timezone.now()
    create_demo_promotion_codes(now=now)
    users = create_demo_users(personas=profile.get("personas"))

    if with_synthetic_school_data:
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
            demo_school_slug=demo_school_slug,
            profile=profile,
        )
        create_demo_standalone_school_service_purchase(user=users["new"], now=now)

    if with_synthetic_reviews:
        demo_school = get_demo_managed_school(slug=demo_school_slug)
        offers = get_demo_course_offers(
            school=demo_school,
            categories=profile["scenario_categories"],
        )
        # A single-category school names the same one twice, and a review
        # generator handed the same category twice would weight it twice.
        review_categories = [offers["b"].category]
        if offers["a"].category_id != offers["b"].category_id:
            review_categories.append(offers["a"].category)
        create_demo_synthetic_reviews(
            school=demo_school,
            categories=review_categories,
            scenario_key=f"demo:school:{demo_school_slug}",
            now=now,
        )

    create_demo_driver_zone_glossary_terms()
    create_demo_driver_zone_exam_mistakes()
    create_demo_driver_zone_posts(
        editorial_author=users["manager"],
        material_author=users["instructor"],
        user_state_users=(
            users["student"],
            users["theory_heavy"],
            users["enrolled"],
            users["passed"],
            users["candidate"],
        ),
        now=now,
    )
    create_demo_payment_showcase(users=users, now=now)
    if profile is not DEFAULT_PRESENTATION_PROFILE:
        # A pilot takes no payment online; the showcase's checkouts would read as the school's.
        UserNotification.objects.filter(
            user__in=users.values(),
            type__in=(
                UserNotificationType.PAYMENT_STATUS,
                UserNotificationType.PAYMENT_REFUND,
                UserNotificationType.PAYMENT_SUBSCRIPTION,
                UserNotificationType.PAYMENT_COMPLAINT,
            ),
        ).delete()
    # Attempts are whole days ago plus minutes; counted from yesterday 13:00 in a
    # presentation, they sit in office hours whatever hour the seed ran.
    theory_now = now
    if profile is not DEFAULT_PRESENTATION_PROFILE:
        theory_now = demo_datetime_at(now, days_offset=-1, hour=13)
    create_demo_theory_progress(users=users, questions=questions, now=theory_now)

    if with_admin:
        create_demo_admin_user(now=now)


def print_demo_seed_summary(
    command,
    *,
    with_admin: bool,
    with_synthetic_school_data: bool,
    with_synthetic_reviews: bool = False,
    demo_school_slug: str = DEMO_MANAGED_SCHOOL_SLUG,
):
    write_demo_seed_summary(
        command.stdout,
        command.style,
        with_admin=with_admin,
        with_synthetic_school_data=with_synthetic_school_data,
        with_synthetic_reviews=with_synthetic_reviews,
        demo_school_slug=demo_school_slug,
    )
