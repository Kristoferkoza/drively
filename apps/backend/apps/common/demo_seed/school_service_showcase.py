from django.core.management.base import CommandError

from apps.payments.checkouts import create_school_service_checkout
from apps.payments.choices import PaymentScenario
from apps.schools.models import DrivingSchool, SchoolService

from .payments import ensure_approved_demo_seller_account

DEMO_STANDALONE_SERVICE_SCHOOL_NAME = "AUTOWERA"
DEMO_STANDALONE_SERVICE_CITY = "Warszawa"
DEMO_DRIVING_HOURS_SERVICE_NAME = "Jazda doszkalająca B"
DEMO_EXAM_CAR_SERVICE_NAME = "Podstawienie auta na egzamin B automat"
DEMO_STANDALONE_SERVICE_IDEMPOTENCY_KEY = "demo-seed-standalone-school-service-cart"


def get_demo_standalone_service_school() -> DrivingSchool:
    try:
        return DrivingSchool.objects.get(
            name=DEMO_STANDALONE_SERVICE_SCHOOL_NAME,
            city=DEMO_STANDALONE_SERVICE_CITY,
        )
    except DrivingSchool.DoesNotExist as exc:
        raise CommandError(
            "Demo standalone service purchase requires AUTOWERA from the real "
            "Warsaw seed. Run seed_school_course_offers before seed_demo_data "
            "or omit --skip-offers."
        ) from exc


def get_demo_standalone_service(*, school: DrivingSchool, name: str) -> SchoolService:
    try:
        return SchoolService.objects.get(
            school=school,
            name=name,
            is_active=True,
            available_standalone=True,
        )
    except SchoolService.DoesNotExist as exc:
        raise CommandError(
            "Demo standalone service purchase requires active standalone service "
            f"{name!r} for {school.name}."
        ) from exc


def create_demo_standalone_school_service_purchase(*, user, now):
    """Create a paid standalone school-service cart for a user without a course."""

    school = get_demo_standalone_service_school()
    # A school in onboarding cannot sell (L26-PAY-02), and this showcase is a
    # purchase: the demo starts after onboarding, so the school is approved here
    # for the same reason the course checkout approves the one it buys from.
    ensure_approved_demo_seller_account(school)
    driving_hours = get_demo_standalone_service(
        school=school,
        name=DEMO_DRIVING_HOURS_SERVICE_NAME,
    )
    exam_car = get_demo_standalone_service(
        school=school,
        name=DEMO_EXAM_CAR_SERVICE_NAME,
    )

    result = create_school_service_checkout(
        user=user,
        service_items=(
            {"serviceUuid": str(driving_hours.uuid), "quantity": 10},
            {"serviceUuid": str(exam_car.uuid), "quantity": 1},
        ),
        scenario=PaymentScenario.SUCCESS,
        idempotency_key=DEMO_STANDALONE_SERVICE_IDEMPOTENCY_KEY,
        require_consents=False,
    )
    session = result.session
    metadata = {
        **(session.metadata or {}),
        "demoSeed": True,
        "standaloneSchoolServiceSeed": True,
        "scenario": "standalone-school-service-cart",
        "demoUserEmail": user.email,
        "demoSchoolName": school.name,
    }
    session.metadata = metadata
    session.save(update_fields=("metadata", "updated_at"))

    order = getattr(session, "order", None)
    if order is not None:
        order.metadata = {
            **(order.metadata or {}),
            "demoSeed": True,
            "standaloneSchoolServiceSeed": True,
        }
        order.save(update_fields=("metadata", "updated_at"))

    for service_order in session.school_service_orders.all():
        service_order.metadata = {
            **(service_order.metadata or {}),
            "demoSeed": True,
            "standaloneSchoolServiceSeed": True,
            "seededAt": now.isoformat(),
        }
        service_order.save(update_fields=("metadata", "updated_at"))

    return session
