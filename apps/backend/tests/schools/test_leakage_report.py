"""AN-08 slice 2 — the internal leakage report.

Three metrics are computable on today's schema (source structure,
cancel-and-rebook, panel-only school); two wait on Phase 8 and must be reported
as waiting, not folded into a false total. The report counts only REAL data —
anything registered as synthetic in DemoSeedRecord is excluded.
"""

from datetime import date, timedelta

import pytest
from django.contrib.auth import get_user_model
from django.contrib.contenttypes.models import ContentType
from django.utils import timezone
from rest_framework.test import APIClient

from apps.common.models import DemoSeedRecord
from apps.payments.choices import (
    CheckoutSessionStatus,
    PaymentAccessMode,
    PaymentProductType,
    PaymentProvider,
    PaymentRefundStatus,
    PaymentScenario,
)
from apps.payments.models import (
    PaymentCheckoutSession,
    PaymentProduct,
    PaymentRefund,
)
from apps.schools.models import (
    CourseEnrollment,
    CourseEnrollmentSource,
    DrivingLesson,
    DrivingLessonStatus,
    SchoolCourseOffer,
    SchoolStaffMembership,
    SchoolVehicle,
)
from apps.schools.selectors.leakage import build_leakage_report
from tests.helpers.schools import create_school, create_user, get_category

pytestmark = pytest.mark.django_db


def _enrollment(user, school, source, created_at=None, **extra):
    extra.setdefault("started_at", date(2026, 1, 10))
    enrollment = CourseEnrollment.objects.create(
        user=user,
        school=school,
        category="B",
        source=source,
        **extra,
    )
    if created_at is not None:
        CourseEnrollment.objects.filter(pk=enrollment.pk).update(created_at=created_at)
        enrollment.refresh_from_db()
    return enrollment


def _mark_synthetic(obj):
    DemoSeedRecord.objects.create(
        scenario_key="test-synthetic",
        content_type=ContentType.objects.get_for_model(obj),
        object_id=obj.pk,
    )


def test_source_structure_counts_real_enrollments_and_excludes_synthetic():
    school = create_school("OSK Struktura")
    _enrollment(create_user("s1@example.com"), school, CourseEnrollmentSource.MARKETPLACE)
    _enrollment(create_user("s2@example.com"), school, CourseEnrollmentSource.MARKETPLACE)
    _enrollment(create_user("s3@example.com"), school, CourseEnrollmentSource.SCHOOL_DIRECT)
    synthetic = _enrollment(
        create_user("s4@example.com"), school, CourseEnrollmentSource.MARKETPLACE
    )
    _mark_synthetic(synthetic)

    report = build_leakage_report(timezone.now())
    structure = report["sourceStructure"]

    assert structure["platform"]["MARKETPLACE"] == 2  # synthetic one excluded
    assert structure["platform"]["SCHOOL_DIRECT"] == 1
    assert structure["platform"]["total"] == 3
    school_row = next(row for row in structure["schools"] if row["schoolName"] == "OSK Struktura")
    assert school_row["totals"]["MARKETPLACE"] == 2
    assert school_row["city"] == "Kraków"


def test_cancel_and_rebook_detects_a_refund_followed_by_a_direct_rebook():
    now = timezone.now()
    school = create_school("OSK Rebook")
    offer = SchoolCourseOffer.objects.create(school=school, category=get_category("B"))
    buyer = create_user("rebooker@example.com")

    product = PaymentProduct.objects.create(
        code="leakage-course",
        name="Kurs",
        product_type=PaymentProductType.COURSE_ENROLLMENT,
        access_mode=PaymentAccessMode.ONE_TIME,
    )
    session = PaymentCheckoutSession.objects.create(
        user=buyer,
        product=product,
        provider=PaymentProvider.DEMO,
        provider_reference="leakage-session-1",
        scenario=PaymentScenario.SUCCESS,
        status=CheckoutSessionStatus.SUCCEEDED,
        amount=4800,
        platform_commission_rate="1.50",
        source_type="course_enrollment",
        source_id=str(offer.uuid),
    )
    refund = PaymentRefund.objects.create(
        checkout_session=session,
        provider=PaymentProvider.DEMO,
        provider_reference="leakage-refund-1",
        status=PaymentRefundStatus.SUCCEEDED,
        amount=4800,
        processed_at=now - timedelta(days=40),
    )

    # Same buyer reappears at the same school as SCHOOL_DIRECT, inside 60 days.
    _enrollment(
        buyer,
        school,
        CourseEnrollmentSource.SCHOOL_DIRECT,
        created_at=refund.processed_at + timedelta(days=10),
    )

    report = build_leakage_report(now)
    cancel = report["cancelAndRebook"]

    assert len(cancel["pairs"]) == 1
    assert cancel["pairs"][0]["schoolName"] == "OSK Rebook"
    assert cancel["pairs"][0]["daysBetween"] == 10
    assert cancel["perSchool"][0]["count"] == 1


def test_cancel_and_rebook_ignores_a_rebook_outside_the_window():
    now = timezone.now()
    school = create_school("OSK Late")
    offer = SchoolCourseOffer.objects.create(school=school, category=get_category("B"))
    buyer = create_user("late-rebooker@example.com")
    product = PaymentProduct.objects.create(
        code="leakage-course-late",
        name="Kurs",
        product_type=PaymentProductType.COURSE_ENROLLMENT,
        access_mode=PaymentAccessMode.ONE_TIME,
    )
    session = PaymentCheckoutSession.objects.create(
        user=buyer,
        product=product,
        provider=PaymentProvider.DEMO,
        provider_reference="leakage-session-2",
        scenario=PaymentScenario.SUCCESS,
        status=CheckoutSessionStatus.SUCCEEDED,
        amount=4800,
        platform_commission_rate="1.50",
        source_type="course_enrollment",
        source_id=str(offer.uuid),
    )
    refund = PaymentRefund.objects.create(
        checkout_session=session,
        provider=PaymentProvider.DEMO,
        provider_reference="leakage-refund-2",
        status=PaymentRefundStatus.SUCCEEDED,
        amount=4800,
        processed_at=now - timedelta(days=200),
    )
    _enrollment(
        buyer,
        school,
        CourseEnrollmentSource.SCHOOL_DIRECT,
        created_at=refund.processed_at + timedelta(days=90),  # beyond the 60-day window
    )

    report = build_leakage_report(now)
    assert report["cancelAndRebook"]["pairs"] == []


def test_panel_only_school_is_active_with_zero_marketplace_sales():
    now = timezone.now()
    panel_only = create_school("OSK Tylko Panel")
    selling = create_school("OSK Sprzedaje")

    # Both schools run a recent lesson (operationally active).
    for school in (panel_only, selling):
        student = create_user(f"student-{school.pk}@example.com")
        instructor = create_user(f"instructor-{school.pk}@example.com")
        membership = SchoolStaffMembership.objects.create(user=instructor, school=school)
        enrollment = _enrollment(student, school, CourseEnrollmentSource.SCHOOL_DIRECT)
        vehicle = SchoolVehicle.objects.create(
            school=school,
            license_category=get_category("B"),
            brand="Toyota",
            model="Yaris",
            year=2025,
        )
        DrivingLesson.objects.create(
            enrollment=enrollment,
            school=school,
            instructor=membership,
            vehicle=vehicle,
            category=get_category("B"),
            status=DrivingLessonStatus.SCHEDULED,
            starts_at=now - timedelta(days=5),
            ends_at=now - timedelta(days=5) + timedelta(minutes=90),
            practice_units=2,
        )

    # Only the selling school has a marketplace enrollment.
    _enrollment(create_user("buyer@example.com"), selling, CourseEnrollmentSource.MARKETPLACE)

    report = build_leakage_report(now)
    names = [row["schoolName"] for row in report["panelOnlySchools"]]

    assert "OSK Tylko Panel" in names
    assert "OSK Sprzedaje" not in names


def test_waiting_metrics_are_reported_not_faked():
    report = build_leakage_report(timezone.now())
    keys = {metric["key"] for metric in report["waitingMetrics"]}
    assert keys == {"leadToDirect", "contactWithoutCheckout"}
    for metric in report["waitingMetrics"]:
        assert metric["blockedBy"] in {"L26-MKT-01", "L26-FUNNEL-01"}


def test_leakage_report_endpoint_is_staff_only():
    school = create_school("OSK Endpoint")
    _enrollment(
        create_user("endpoint-buyer@example.com"),
        school,
        CourseEnrollmentSource.MARKETPLACE,
    )

    member = create_user("not-staff@example.com")
    staff = get_user_model().objects.create_user(
        email="drively-staff@example.com",
        password="StrongPass123!",
        is_staff=True,
    )

    url = "/api/v1/schools/admin/leakage-report/"
    member_client = APIClient()
    member_client.force_authenticate(user=member)
    staff_client = APIClient()
    staff_client.force_authenticate(user=staff)

    assert member_client.get(url).status_code == 403
    staff_response = staff_client.get(url)
    assert staff_response.status_code == 200
    assert staff_response.data["sourceStructure"]["platform"]["MARKETPLACE"] == 1
    assert "waitingMetrics" in staff_response.data
