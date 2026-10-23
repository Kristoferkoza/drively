"""The panel lists guarded against N+1 without a fixed query budget: each request is served
over a small and a doubled dataset and the counts must match. Failures name the endpoint and
both counts; the last two tests keep every panel list, paged or whole, guarded or excused.
"""

import inspect
import re
import sys
from datetime import date, timedelta
from pathlib import Path

import pytest
from django.db import connection
from django.test import override_settings
from django.test.utils import CaptureQueriesContext
from django.urls import URLResolver, get_resolver
from django.utils import timezone
from rest_framework.test import APIClient

from apps.common.query_serializers import PagedQuerySerializer
from apps.payments.choices import (
    CheckoutSessionStatus,
    PaymentAccessMode,
    PaymentProductType,
    PaymentProvider,
)
from apps.payments.models import PaymentCheckoutSession, PaymentProduct
from apps.schools.models import (
    Branch,
    CandidateProfile,
    CandidateProfileStatus,
    CourseEnrollment,
    CourseExam,
    CourseExamKind,
    CourseExamStatus,
    CourseExamType,
    CourseRequirementStatus,
    DrivingLessonStatus,
    OfficeTask,
    SchoolAnnouncement,
    SchoolCourseOffer,
    SchoolReview,
    SchoolReviewStatus,
    SchoolService,
    SchoolServiceFulfillmentType,
    SchoolServiceOrder,
    SchoolServiceOrderStatus,
    SchoolServiceType,
    SchoolStaffDataScope,
    SchoolStaffJoinRequest,
    SchoolStaffMembership,
    SchoolVehicle,
    StudentLead,
    StudentLeadStatus,
    TheoryAttendance,
    TheoryAttendanceStatus,
    TheorySession,
)
from apps.schools.permissions import INSTRUCTOR_WORK_PERMISSIONS, OWNER_WORK_PERMISSIONS
from apps.schools.services.branches import ensure_default_branch
from apps.schools.services.course_chat import send_course_chat_message
from apps.schools.services.documents import ensure_school_course_documents
from apps.schools.services.lesson_documentation import ensure_lesson_completion_documentation
from tests.helpers.api import authenticated_client
from tests.helpers.schools import (
    create_driving_lesson,
    create_enrollment,
    create_membership,
    create_school,
    create_user,
    create_vehicle,
    get_category,
)

pytestmark = pytest.mark.django_db

BASE_ROWS = 3
DOUBLED_ROWS = 6


@pytest.fixture
def panel():
    """A school, an owner who can see everything, and a client acting as them."""
    school = create_school("OSK Zapytania")
    owner = create_user("owner-queries@example.com", first_name="Ola", last_name="Wlascicielka")
    # Owner set alone: dict | dict lets the right operand win, so merging the
    # instructor set on top switched the finance permissions back off.
    create_membership(
        owner,
        school,
        OWNER_WORK_PERMISSIONS,
        categories=["B"],
    )
    client = authenticated_client(owner)
    return {"school": school, "owner": owner, "client": client}


def _add_students(school, count, offset=0, category="B"):
    for index in range(offset, offset + count):
        student = create_user(f"student-{index}@example.com", first_name=f"Kursant{index}")
        create_enrollment(
            user=student,
            school=school,
            category=category,
            course_label="Standardowy",
            status="ACTIVE",
            started_at=date(2026, 1, 10),
            practice_done=5,
            practice_required=30,
        )


def _add_staff(school, count, offset=0):
    for index in range(offset, offset + count):
        user = create_user(f"instructor-{index}@example.com", first_name=f"Instruktor{index}")
        create_membership(
            user,
            school,
            INSTRUCTOR_WORK_PERMISSIONS,
            categories=["B"],
        )


def _add_lessons(school, count, offset=0):
    category = get_category("B")
    instructor = SchoolStaffMembership.objects.filter(school=school).first()
    vehicle = SchoolVehicle.objects.filter(school=school).first() or create_vehicle(
        school,
        category,
    )
    enrollment = CourseEnrollment.objects.filter(school=school).first()
    start = timezone.now() + timedelta(days=1)
    for index in range(offset, offset + count):
        create_driving_lesson(
            school=school,
            enrollment=enrollment,
            instructor=instructor,
            vehicle=vehicle,
            category=category,
            starts_at=start + timedelta(hours=index * 2),
            ends_at=start + timedelta(hours=index * 2 + 1),
        )


def _add_checkouts(school, count, offset=0):
    product = PaymentProduct.objects.first()
    if product is None:
        return
    enrollment = CourseEnrollment.objects.filter(school=school).first()
    for index in range(offset, offset + count):
        PaymentCheckoutSession.objects.create(
            user=enrollment.user,
            product=product,
            product_type=product.product_type,
            access_mode=product.access_mode,
            provider=PaymentProvider.DEMO,
            provider_reference=f"QUERIES-{index}",
            status=CheckoutSessionStatus.SUCCEEDED,
            amount=10000,
            currency="PLN",
            platform_commission_rate="5.00",
            source_type="course_enrollment",
            source_id=str(enrollment.uuid),
        )


def _count_queries(client, url):
    """Serve the request once and count its queries, read before anything clears the log:
    `captured_queries` slices it on read and would return zero.
    """

    with CaptureQueriesContext(connection) as captured:
        response = client.get(url)
    return response, len(captured.captured_queries)


def _assert_no_growth(client, url, grow, label):
    """The same request over twice the data must not cost more queries."""
    first_response, first_count = _count_queries(client, url)
    assert first_response.status_code == 200, f"{label}: {first_response.status_code}"

    grow()

    second_response, second_count = _count_queries(client, url)
    assert second_response.status_code == 200, f"{label}: {second_response.status_code}"

    assert second_count <= first_count, (
        f"{label} ({url}) took {first_count} queries over {BASE_ROWS} rows and "
        f"{second_count} over {DOUBLED_ROWS}. A count that grows with the rows is an "
        "N+1: the view is fetching something per result instead of once."
    )


def test_students_list_does_not_query_per_student(panel):
    school = panel["school"]
    _add_students(school, BASE_ROWS)

    _assert_no_growth(
        panel["client"],
        f"/api/v1/schools/memberships/{school.slug}/students/",
        lambda: _add_students(school, BASE_ROWS, offset=BASE_ROWS),
        "lista kursantów",
    )


def _add_students_with_documents(school, count, offset=0, category="B"):
    """Courses plus the placeholder rows their creating path leaves,
    so the serializer has documents to show an N+1 on.
    """
    _add_students(school, count, offset=offset, category=category)
    ensure_school_course_documents(school)


def test_documents_list_does_not_query_per_course(panel):
    """Three courses with their placeholders, then six; serializing twice the
    rows must not cost more queries."""
    school = panel["school"]
    _add_students_with_documents(school, BASE_ROWS)

    _assert_no_growth(
        panel["client"],
        f"/api/v1/schools/memberships/{school.uuid}/documents/",
        lambda: _add_students_with_documents(school, BASE_ROWS, offset=BASE_ROWS),
        "documents list",
    )


def test_documents_list_does_not_query_per_course_outside_the_catalog(panel):
    """A category code missing from the catalog counts as resolved,
    or imported courses bring the N+1 back.
    """
    school = panel["school"]
    _add_students_with_documents(school, BASE_ROWS, category="B96")

    _assert_no_growth(
        panel["client"],
        f"/api/v1/schools/memberships/{school.uuid}/documents/",
        lambda: _add_students_with_documents(school, BASE_ROWS, offset=BASE_ROWS, category="B96"),
        "documents list, code outside the catalog",
    )


def test_staff_list_does_not_query_per_member(panel):
    school = panel["school"]
    _add_staff(school, BASE_ROWS)

    _assert_no_growth(
        panel["client"],
        f"/api/v1/schools/memberships/{school.slug}/staff/",
        lambda: _add_staff(school, BASE_ROWS, offset=BASE_ROWS),
        "lista kadry",
    )


def test_staff_card_does_not_query_per_lesson(panel):
    school = panel["school"]
    _add_students(school, 1)
    _add_lessons(school, BASE_ROWS)
    instructor = SchoolStaffMembership.objects.filter(school=school).first()

    _assert_no_growth(
        panel["client"],
        f"/api/v1/schools/memberships/{school.slug}/staff/{instructor.user.uuid}/",
        lambda: _add_lessons(school, BASE_ROWS, offset=BASE_ROWS),
        "karta pracownika",
    )


def _add_card_rows(school, count, offset=0):
    """Lessons and exams on the first course, two of the lists the student card renders."""
    _add_lessons(school, count, offset=offset)
    enrollment = CourseEnrollment.objects.filter(school=school).first()
    examiner = SchoolStaffMembership.objects.filter(school=school).first()
    for index in range(offset, offset + count):
        CourseExam.objects.create(
            enrollment=enrollment,
            school=school,
            kind=CourseExamKind.INTERNAL,
            type=CourseExamType.PRACTICAL,
            status=CourseExamStatus.SCHEDULED,
            scheduled_at=timezone.now() + timedelta(days=index + 1),
            examiner=examiner,
            created_by=examiner.user,
            updated_by=examiner.user,
        )


def test_student_card_does_not_query_per_lesson_or_exam(panel):
    school = panel["school"]
    _add_students(school, 1)
    _add_card_rows(school, BASE_ROWS)
    enrollment = CourseEnrollment.objects.get(school=school)

    _assert_no_growth(
        panel["client"],
        f"/api/v1/schools/memberships/{school.slug}/students/{enrollment.uuid}/",
        lambda: _add_card_rows(school, BASE_ROWS, offset=BASE_ROWS),
        "student card",
    )


def test_calendar_range_does_not_query_per_lesson(panel):
    school = panel["school"]
    _add_students(school, 1)
    _add_staff(school, 1)
    _add_lessons(school, BASE_ROWS)

    start = (timezone.now() - timedelta(days=1)).date().isoformat()
    end = (timezone.now() + timedelta(days=30)).date().isoformat()

    _assert_no_growth(
        panel["client"],
        f"/api/v1/schools/memberships/{school.slug}/calendar/range/?dateFrom={start}&dateTo={end}",
        lambda: _add_lessons(school, BASE_ROWS, offset=BASE_ROWS),
        "kalendarz szkoły",
    )


def test_operations_inbox_does_not_query_per_row(panel):
    school = panel["school"]
    _add_students(school, BASE_ROWS)

    _assert_no_growth(
        panel["client"],
        f"/api/v1/schools/memberships/{school.slug}/operations/inbox/",
        lambda: _add_students(school, BASE_ROWS, offset=BASE_ROWS),
        "skrzynka operacyjna",
    )


def test_finances_overview_does_not_query_per_payment(panel):
    school = panel["school"]
    _add_students(school, 1)
    _add_checkouts(school, BASE_ROWS)

    _assert_no_growth(
        panel["client"],
        f"/api/v1/schools/memberships/{school.slug}/finances/",
        lambda: _add_checkouts(school, BASE_ROWS, offset=BASE_ROWS),
        "finanse szkoły",
    )


def _add_public_schools(count, offset=0):
    """Schools a stranger can find: the search joins on active offers,
    so bare schools would measure an empty list twice.
    """

    category = get_category("B")
    for index in range(offset, offset + count):
        school = create_school(f"OSK Publiczna {index}")
        SchoolCourseOffer.objects.create(
            school=school,
            category=category,
            base_price=4000 + index,
        )


@override_settings(FEATURE_MARKETPLACE=True)
def test_public_search_returns_something_to_count():
    """Guards the guard below: an empty result set proves nothing about N+1."""
    _add_public_schools(BASE_ROWS)

    response = APIClient().get("/api/v1/schools/search/")

    assert response.status_code == 200
    assert len(response.json()["items"]) == BASE_ROWS


@override_settings(FEATURE_MARKETPLACE=True)
def test_public_search_does_not_query_per_school():
    """The marketplace's front door, here because every visitor pays for it first;
    it once took 103 queries for 10 results.
    """

    _add_public_schools(BASE_ROWS)

    _assert_no_growth(
        APIClient(),
        "/api/v1/schools/search/",
        lambda: _add_public_schools(BASE_ROWS, offset=BASE_ROWS),
        "wyszukiwarka publiczna",
    )


_OFFER_CATEGORY_CODES = ("B", "A", "A1", "A2", "B1", "C", "C1", "D", "D1", "T", "AM", "PT")


def _add_offers(school, count, offset=0):
    # A school may hold at most one offer per category
    # (`unique_school_course_offer_category`), so growing the offer count on
    # one school has to add distinct categories, not repeat "B".
    for index in range(offset, offset + count):
        SchoolCourseOffer.objects.create(
            school=school,
            category=get_category(_OFFER_CATEGORY_CODES[index]),
            base_price=4000 + index,
        )


@override_settings(FEATURE_MARKETPLACE=True)
def test_public_school_profile_does_not_query_per_offer():
    """The growth dimension is offers on one school: offers, variants and theory options,
    each fetched through the prefetch and again through the serializer's filtered call.
    """

    school = create_school("OSK Zapytania Profil")
    _add_offers(school, BASE_ROWS)

    _assert_no_growth(
        APIClient(),
        f"/api/v1/schools/public/by-slug/{school.slug}/",
        lambda: _add_offers(school, BASE_ROWS, offset=BASE_ROWS),
        "profil szkoły",
    )


def _add_waiting_students(school, count, offset=0):
    """Learners queuing for an instructor of their own, on a course with no offer: rows and
    instructors grow together, so a per-instructor query shows up as well as a per-row one.
    """
    for index in range(offset, offset + count):
        instructor = create_membership(
            create_user(f"preferred-{index}@example.com", first_name=f"Preferowany{index}"),
            school,
            INSTRUCTOR_WORK_PERMISSIONS,
            categories=["B"],
        )
        create_enrollment(
            user=create_user(f"waiting-{index}@example.com", first_name=f"Czeka{index}"),
            school=school,
            category="B",
            course_label="Standardowy",
            status="ACTIVE",
            started_at=date(2026, 1, 10),
            preferred_instructor=instructor,
        )


def test_waiting_instructor_queue_does_not_query_per_learner(panel):
    """Three queries per waiting learner (the queue, the older half of it
    and the instructor's workload), plus the catalog lookup a course without an
    offer pays for its document requirements."""
    school = panel["school"]
    _add_waiting_students(school, BASE_ROWS)

    _assert_no_growth(
        panel["client"],
        f"/api/v1/schools/memberships/{school.slug}/students/waiting-instructor/",
        lambda: _add_waiting_students(school, BASE_ROWS, offset=BASE_ROWS),
        "kolejka do instruktora",
    )


def _add_register_entries(school, count, offset=0):
    """Register rows carrying the two things the book reads for every entry: the
    candidate profile behind the PKK column and the attendance behind the hours."""
    starts_at = timezone.now()
    session = TheorySession.objects.create(
        school=school,
        topic="Znaki drogowe",
        location="Sala 1",
        starts_at=starts_at,
        ends_at=starts_at + timedelta(hours=2),
    )
    for index in range(offset, offset + count):
        enrollment = create_enrollment(
            user=create_user(f"register-{index}@example.com", first_name=f"Ewidencja{index}"),
            school=school,
            category="B",
            course_label="Standardowy",
            status="ACTIVE",
            started_at=date(2026, 3, 1),
        )
        profile = CandidateProfile.objects.create(
            user=enrollment.user,
            category=enrollment.category,
            pkk_number=f"PKK-{index}",
            status=CandidateProfileStatus.AVAILABLE,
        )
        CourseRequirementStatus.objects.create(enrollment=enrollment, candidate_profile=profile)
        TheoryAttendance.objects.create(
            session=session,
            enrollment=enrollment,
            status=TheoryAttendanceStatus.PRESENT,
        )


def test_training_register_does_not_query_per_entry(panel):
    """The register is the whole book rather than a page, so a query per
    entry is paid for every course the school has ever run."""
    school = panel["school"]
    _add_register_entries(school, BASE_ROWS)

    _assert_no_growth(
        panel["client"],
        f"/api/v1/schools/memberships/{school.uuid}/training-register/",
        lambda: _add_register_entries(school, BASE_ROWS, offset=BASE_ROWS),
        "książka ewidencji",
    )


def _add_backdated_lessons(school, recorded_by, count, offset=0):
    """Past lessons entered after the fact, each naming who recorded it.

    The name is what the serializer dereferences, so lessons without one would
    leave the missing join invisible.
    """
    category = get_category("B")
    instructor = SchoolStaffMembership.objects.filter(school=school).first()
    vehicle = SchoolVehicle.objects.filter(school=school).first() or create_vehicle(
        school,
        category,
    )
    enrollment = CourseEnrollment.objects.filter(school=school).first()
    start = timezone.now() - timedelta(days=30)
    for index in range(offset, offset + count):
        create_driving_lesson(
            school=school,
            enrollment=enrollment,
            instructor=instructor,
            vehicle=vehicle,
            category=category,
            starts_at=start + timedelta(hours=index * 2),
            ends_at=start + timedelta(hours=index * 2 + 1),
            status=DrivingLessonStatus.COMPLETED,
            scheduled_backdated_at=timezone.now(),
            scheduled_backdated_by=recorded_by,
        )


def test_past_lessons_list_does_not_query_per_backdated_lesson(panel):
    """`scheduledBackdatedByName` reads a user the list never joined, so
    a school that enters lessons after the fact pays one query per row."""
    school = panel["school"]
    _add_students(school, 1)
    _add_staff(school, 1)
    _add_backdated_lessons(school, panel["owner"], BASE_ROWS)

    _assert_no_growth(
        panel["client"],
        f"/api/v1/schools/memberships/{school.slug}/lessons/?scope=past",
        lambda: _add_backdated_lessons(school, panel["owner"], BASE_ROWS, offset=BASE_ROWS),
        "lista lekcji, zakończone",
    )


def _add_outstanding_entries(school, count, offset=0):
    """Completed lessons with their official entry, ended in the past so the entry is outstanding."""
    category = get_category("B")
    instructor = SchoolStaffMembership.objects.filter(school=school).first()
    vehicle = SchoolVehicle.objects.filter(school=school).first() or create_vehicle(
        school,
        category,
    )
    enrollment = CourseEnrollment.objects.filter(school=school).first()
    start = timezone.now() - timedelta(days=10)
    for index in range(offset, offset + count):
        lesson = create_driving_lesson(
            school=school,
            enrollment=enrollment,
            instructor=instructor,
            vehicle=vehicle,
            category=category,
            starts_at=start + timedelta(hours=index * 2),
            ends_at=start + timedelta(hours=index * 2 + 1),
            status=DrivingLessonStatus.COMPLETED,
        )
        ensure_lesson_completion_documentation(lesson=lesson, created_by=instructor.user)


def test_outstanding_documentation_does_not_query_per_entry(panel):
    school = panel["school"]
    _add_students(school, 1)
    _add_staff(school, 1)
    _add_outstanding_entries(school, BASE_ROWS)

    _assert_no_growth(
        panel["client"],
        f"/api/v1/schools/memberships/{school.slug}/lessons/documentation/outstanding/",
        lambda: _add_outstanding_entries(school, BASE_ROWS, offset=BASE_ROWS),
        "zaległa dokumentacja",
    )


def _add_theory_sessions(school, count, offset=0):
    """Theory classes each naming an instructor and a branch, the two joins the list serializes."""
    instructors = list(SchoolStaffMembership.objects.filter(school=school).order_by("id"))
    start = timezone.now() + timedelta(days=1)
    for index in range(offset, offset + count):
        TheorySession.objects.create(
            school=school,
            branch=Branch.objects.create(school=school, name=f"Oddział teorii {index}"),
            instructor=instructors[index % len(instructors)],
            topic=f"Znaki drogowe {index}",
            location=f"Sala {index}",
            starts_at=start + timedelta(hours=index * 3),
            ends_at=start + timedelta(hours=index * 3 + 2),
        )


def test_theory_sessions_list_does_not_query_per_session(panel):
    school = panel["school"]
    _add_staff(school, 2)
    _add_theory_sessions(school, BASE_ROWS)

    _assert_no_growth(
        panel["client"],
        f"/api/v1/schools/memberships/{school.slug}/theory-sessions/",
        lambda: _add_theory_sessions(school, BASE_ROWS, offset=BASE_ROWS),
        "zajęcia teorii",
    )


def _add_reviews(school, count, offset=0):
    """Public reviews over different categories, the join each row serializes."""
    for index in range(offset, offset + count):
        SchoolReview.objects.create(
            school=school,
            category=get_category(_OFFER_CATEGORY_CODES[index % len(_OFFER_CATEGORY_CODES)]),
            author_name=f"Autor {index}",
            rating=1 + index % 5,
            comment=f"Opinia {index}",
            status=SchoolReviewStatus.PUBLIC,
        )


def test_reviews_list_does_not_query_per_review(panel):
    school = panel["school"]
    _add_reviews(school, BASE_ROWS)

    _assert_no_growth(
        panel["client"],
        f"/api/v1/schools/memberships/{school.slug}/reviews/",
        lambda: _add_reviews(school, BASE_ROWS, offset=BASE_ROWS),
        "opinie",
    )


def _add_practical_attempts(school, count, offset=0):
    """WORD practical attempts, each on its own student with an assigned instructor."""
    instructors = list(SchoolStaffMembership.objects.filter(school=school).order_by("id"))
    for index in range(offset, offset + count):
        enrollment = create_enrollment(
            user=create_user(f"attempt-{index}@example.com", first_name=f"Podchodzący{index}"),
            school=school,
            category="B",
            course_label="Standardowy",
            status="ACTIVE",
            started_at=date(2026, 1, 10),
            assigned_instructor=instructors[index % len(instructors)],
        )
        CourseExam.objects.create(
            enrollment=enrollment,
            school=school,
            kind=CourseExamKind.STATE,
            type=CourseExamType.PRACTICAL,
            status=CourseExamStatus.PASSED if index % 2 else CourseExamStatus.FAILED,
            scheduled_at=timezone.now() - timedelta(days=index + 1),
        )


def test_practical_exam_attempts_do_not_query_per_attempt(panel):
    school = panel["school"]
    _add_staff(school, 2)
    _add_practical_attempts(school, BASE_ROWS)

    _assert_no_growth(
        panel["client"],
        f"/api/v1/schools/memberships/{school.slug}/practical-exam-attempts/",
        lambda: _add_practical_attempts(school, BASE_ROWS, offset=BASE_ROWS),
        "podejścia do egzaminu praktycznego",
    )


def _add_exams(school, count, offset=0):
    """Internal exams, each on its own student and naming an examiner, the joins the list serializes."""
    examiners = list(SchoolStaffMembership.objects.filter(school=school).order_by("id"))
    for index in range(offset, offset + count):
        enrollment = create_enrollment(
            user=create_user(f"exam-student-{index}@example.com", first_name=f"Egzamin{index}"),
            school=school,
            category="B",
            course_label="Standardowy",
            status="ACTIVE",
            started_at=date(2026, 1, 10),
        )
        examiner = examiners[index % len(examiners)]
        CourseExam.objects.create(
            enrollment=enrollment,
            school=school,
            kind=CourseExamKind.INTERNAL,
            type=CourseExamType.PRACTICAL,
            status=CourseExamStatus.SCHEDULED,
            scheduled_at=timezone.now() + timedelta(days=index + 1),
            examiner=examiner,
            created_by=examiner.user,
            updated_by=examiner.user,
        )


def test_exams_list_does_not_query_per_exam(panel):
    school = panel["school"]
    _add_staff(school, 2)
    _add_exams(school, BASE_ROWS)

    _assert_no_growth(
        panel["client"],
        f"/api/v1/schools/memberships/{school.slug}/exams/",
        lambda: _add_exams(school, BASE_ROWS, offset=BASE_ROWS),
        "egzaminy",
    )


def _add_service_orders(school, count, offset=0):
    """Paid service orders, each with its own buyer, service and checkout session."""
    for index in range(offset, offset + count):
        user = create_user(f"buyer-{index}@example.com", first_name=f"Kupujący{index}")
        service = SchoolService.objects.create(
            school=school,
            name=f"Usługa zapytań {index}",
            service_type=SchoolServiceType.MEDICAL_EXAM,
            fulfillment_type=SchoolServiceFulfillmentType.MANUAL_FULFILLMENT,
            standalone_price=25000,
            available_standalone=True,
        )
        product = PaymentProduct.objects.create(
            code=f"queries-product-{index}",
            name="Produkt testowy",
            product_type=PaymentProductType.COURSE_ENROLLMENT,
            access_mode=PaymentAccessMode.ONE_TIME,
        )
        session = PaymentCheckoutSession.objects.create(
            user=user,
            product=product,
            product_type=product.product_type,
            access_mode=product.access_mode,
            provider_reference=f"QUERIES-SO-{index}",
            amount=25000,
            platform_commission_rate="5.00",
        )
        SchoolServiceOrder.objects.create(
            user=user,
            school=school,
            service=service,
            checkout_session=session,
            status=SchoolServiceOrderStatus.PAID,
            service_type=SchoolServiceType.MEDICAL_EXAM,
            fulfillment_type=SchoolServiceFulfillmentType.MANUAL_FULFILLMENT,
            quantity=1,
            unit_price=25000,
            total_amount=25000,
            paid_at=timezone.now(),
        )


def test_service_orders_list_does_not_query_per_order(panel):
    school = panel["school"]
    _add_service_orders(school, BASE_ROWS)

    _assert_no_growth(
        panel["client"],
        f"/api/v1/schools/memberships/{school.slug}/service-orders/",
        lambda: _add_service_orders(school, BASE_ROWS, offset=BASE_ROWS),
        "zamówienia usług",
    )


def _add_services(school, count, offset=0):
    """Services each sold in two categories, the relation the catalogue lists."""
    for index in range(offset, offset + count):
        service = SchoolService.objects.create(
            school=school,
            name=f"Usługa katalogu {index}",
            standalone_price=20000,
        )
        service.categories.add(
            get_category(_OFFER_CATEGORY_CODES[index % len(_OFFER_CATEGORY_CODES)]),
            get_category("B"),
        )


def test_services_catalogue_does_not_query_per_service(panel):
    """Not paged, so every service the school sells is served in one response."""
    school = panel["school"]
    _add_services(school, BASE_ROWS)

    _assert_no_growth(
        panel["client"],
        f"/api/v1/schools/memberships/{school.slug}/services/",
        lambda: _add_services(school, BASE_ROWS, offset=BASE_ROWS),
        "katalog usług",
    )


def _add_office_tasks(school, count, offset=0):
    """Open tasks each naming an assignee and a student, the two joins the list reads."""
    assignees = list(SchoolStaffMembership.objects.filter(school=school).order_by("id"))
    enrollments = list(CourseEnrollment.objects.filter(school=school).order_by("id"))
    today = timezone.localdate()
    for index in range(offset, offset + count):
        OfficeTask.objects.create(
            school=school,
            title=f"Zadanie {index}",
            due_on=today + timedelta(days=index - 2),
            assigned_to=assignees[index % len(assignees)],
            enrollment=enrollments[index % len(enrollments)],
        )


def test_office_tasks_board_does_not_query_per_task(panel):
    """Not paged, so every open task the office has is served in one response."""
    school = panel["school"]
    _add_students(school, DOUBLED_ROWS)
    _add_staff(school, 2)
    _add_office_tasks(school, BASE_ROWS)

    _assert_no_growth(
        panel["client"],
        f"/api/v1/schools/memberships/{school.slug}/office-tasks/",
        lambda: _add_office_tasks(school, BASE_ROWS, offset=BASE_ROWS),
        "zadania biura",
    )


def _add_student_leads(school, count, offset=0):
    """Queued inquiries each on its own offer and handled by a staff member, the joins the queue reads."""
    handler = (
        SchoolStaffMembership.objects.filter(school=school).select_related("user").first().user
    )
    for index in range(offset, offset + count):
        category = get_category(_OFFER_CATEGORY_CODES[index])
        offer = SchoolCourseOffer.objects.create(
            school=school,
            category=category,
            base_price=4000 + index,
        )
        StudentLead.objects.create(
            school=school,
            category=category,
            course_offer=offer,
            name=f"Zainteresowany{index}",
            phone="+48 500 100 200",
            status=StudentLeadStatus.CONTACTED,
            handled_at=timezone.now(),
            handled_by=handler,
        )


def test_student_leads_board_does_not_query_per_inquiry(panel):
    """Not paged, so every open inquiry is served in one response."""
    school = panel["school"]
    _add_student_leads(school, BASE_ROWS)

    _assert_no_growth(
        panel["client"],
        f"/api/v1/schools/memberships/{school.slug}/student-leads/",
        lambda: _add_student_leads(school, BASE_ROWS, offset=BASE_ROWS),
        "zapytania",
    )


def _add_announcements(school, count, offset=0):
    """Announcements each by their own author, the join the board reads."""
    for index in range(offset, offset + count):
        SchoolAnnouncement.objects.create(
            school=school,
            title=f"Ogłoszenie {index}",
            content="Treść",
            author=create_user(f"author-{index}@example.com", first_name=f"Autor{index}"),
        )


def test_announcements_board_does_not_query_per_announcement(panel):
    school = panel["school"]
    _add_announcements(school, BASE_ROWS)

    _assert_no_growth(
        panel["client"],
        f"/api/v1/schools/memberships/{school.slug}/announcements/",
        lambda: _add_announcements(school, BASE_ROWS, offset=BASE_ROWS),
        "ogłoszenia",
    )


def _add_branches(school, count, offset=0):
    """Branches each with one member posted to them, the count every row carries."""
    for index in range(offset, offset + count):
        branch = Branch.objects.create(school=school, name=f"Oddział {index}")
        member = create_membership(
            create_user(f"branch-staff-{index}@example.com"),
            school,
            INSTRUCTOR_WORK_PERMISSIONS,
            data_scope=SchoolStaffDataScope.BRANCHES,
        )
        member.branches.add(branch)


def test_branches_list_does_not_query_per_branch(panel):
    school = panel["school"]
    # Created up front: the list repairs a missing default on its first read, which would hide growth.
    ensure_default_branch(school)
    _add_branches(school, BASE_ROWS)

    _assert_no_growth(
        panel["client"],
        f"/api/v1/schools/memberships/{school.slug}/branches/",
        lambda: _add_branches(school, BASE_ROWS, offset=BASE_ROWS),
        "oddziały",
    )


def _add_chat_threads(school, count, offset=0):
    """Learners who each wrote to the school, one thread per course."""
    _add_students(school, count, offset=offset)
    for enrollment in CourseEnrollment.objects.filter(school=school).order_by("id")[offset:]:
        send_course_chat_message(enrollment=enrollment, sender=enrollment.user, body="Dzień dobry")


def test_chat_threads_do_not_query_per_thread(panel):
    school = panel["school"]
    _add_chat_threads(school, BASE_ROWS)

    _assert_no_growth(
        panel["client"],
        f"/api/v1/schools/memberships/{school.slug}/chat/threads/",
        lambda: _add_chat_threads(school, BASE_ROWS, offset=BASE_ROWS),
        "wątki czatu",
    )


def test_course_offers_do_not_query_per_offer(panel):
    """Every offer carries its taken seats, counted once for the whole price list."""
    school = panel["school"]
    _add_offers(school, BASE_ROWS)

    _assert_no_growth(
        panel["client"],
        f"/api/v1/schools/memberships/{school.slug}/course-offers/",
        lambda: _add_offers(school, BASE_ROWS, offset=BASE_ROWS),
        "cennik kursów",
    )


@pytest.mark.parametrize(
    ("url", "label"),
    [
        ("/api/v1/schools/memberships/{slug}/exams/examiner-options/", "egzaminatorzy"),
        ("/api/v1/schools/memberships/{slug}/theory-sessions/instructors/", "prowadzący teorię"),
        ("/api/v1/schools/memberships/{slug}/availability/", "dostępność instruktorów"),
    ],
    ids=["examiners", "theory-instructors", "availability"],
)
def test_staff_lists_do_not_query_per_member(panel, url, label):
    school = panel["school"]
    _add_staff(school, BASE_ROWS)

    _assert_no_growth(
        panel["client"],
        url.format(slug=school.slug),
        lambda: _add_staff(school, BASE_ROWS, offset=BASE_ROWS),
        label,
    )


def test_exam_learner_picker_does_not_query_per_learner(panel):
    school = panel["school"]
    _add_students(school, BASE_ROWS)

    _assert_no_growth(
        panel["client"],
        f"/api/v1/schools/memberships/{school.slug}/exams/student-options/",
        lambda: _add_students(school, BASE_ROWS, offset=BASE_ROWS),
        "kursanci do wyboru na egzamin",
    )


def _add_join_requests(school, count, offset=0):
    for index in range(offset, offset + count):
        SchoolStaffJoinRequest.objects.create(
            school=school,
            user=create_user(f"joiner-{index}@example.com", first_name=f"Chetny{index}"),
        )


def test_join_requests_do_not_query_per_request(panel):
    school = panel["school"]
    _add_join_requests(school, BASE_ROWS)

    _assert_no_growth(
        panel["client"],
        f"/api/v1/schools/memberships/{school.slug}/join-requests/",
        lambda: _add_join_requests(school, BASE_ROWS, offset=BASE_ROWS),
        "prośby o dołączenie",
    )


def _add_vehicles(school, count):
    for _ in range(count):
        create_vehicle(school, get_category("B"))


def test_fleet_list_does_not_query_per_vehicle(panel):
    school = panel["school"]
    _add_vehicles(school, BASE_ROWS)

    _assert_no_growth(
        panel["client"],
        f"/api/v1/schools/memberships/{school.slug}/vehicles/",
        lambda: _add_vehicles(school, BASE_ROWS),
        "flota",
    )


# Every panel list has a guard in this file or a reason here, so a new list
# cannot ship unguarded by omission. Keys are routes after the school segment.
UNGUARDED_BY_DESIGN = {
    "finances/export/": "a file download built by the selector the finances guard covers",
    "staff/<>/membership-audit/": "one member's history, which grows with their status changes",
    "students/preferred-instructors/<>/queue/": "built by the waiting-instructor queue's guarded code",
    "lessons/<>/documentation/amendments/": "one lesson's corrections, a handful at most",
    "lessons/<>/documentation/audit-log/": "one lesson's history, a handful at most",
}

PANEL_PREFIX = "api/v1/schools/memberships/<slug:school_uuid>/"


def _placeholders(route):
    return re.sub(r"<[^>]+>|\{[^}]+\}", "<>", route)


def _walk(patterns, prefix=""):
    for pattern in patterns:
        route = prefix + str(pattern.pattern)
        if isinstance(pattern, URLResolver):
            yield from _walk(pattern.url_patterns, route)
        else:
            yield route, getattr(pattern.callback, "view_class", None)


def _reads_a_page(view_class):
    """A view reading `limit`/`offset` through a PagedQuerySerializer, directly or in a module helper."""
    module = sys.modules[view_class.__module__]
    own = inspect.getsource(view_class)
    helpers = {getattr(module, name, None) for name in re.findall(r"\b(_\w+)\(", own)}
    sources = [own, *(inspect.getsource(h) for h in helpers if inspect.isfunction(h))]
    return any(
        inspect.isclass(query := getattr(module, name, None))
        and issubclass(query, PagedQuerySerializer)
        for source in sources
        for name in re.findall(r"read_query\(\s*(\w+)", source)
    )


def _serves_rows(view_class):
    """A GET serializing a whole collection itself, which no page bounds."""
    get = getattr(view_class, "get", None)
    return get is not None and "many=True" in inspect.getsource(get)


def _listed_panel_routes():
    return {
        _placeholders(route[len(PANEL_PREFIX) :])
        for route, view_class in _walk(get_resolver().url_patterns)
        if view_class
        and route.startswith(PANEL_PREFIX)
        and (_reads_a_page(view_class) or _serves_rows(view_class))
    }


def _guarded_routes():
    source = Path(__file__).read_text(encoding="utf-8")
    return {
        _placeholders(route)
        for route in re.findall(r'/api/v1/schools/memberships/\{[^}]+\}/([^"?]*)', source)
    }


def test_every_panel_list_is_guarded_or_excused():
    listed = _listed_panel_routes()
    # A detector that stopped matching would pass forever, so it must find one list of each kind.
    assert {"students/", "vehicles/"} <= listed, sorted(listed)

    unguarded = listed - _guarded_routes() - set(UNGUARDED_BY_DESIGN)
    assert not unguarded, (
        f"Panel lists with no query-count guard: {sorted(unguarded)}. Add a guard "
        "to this file in the same change, or a reason to UNGUARDED_BY_DESIGN."
    )


def test_every_excuse_names_a_list_that_is_still_unguarded():
    stale = set(UNGUARDED_BY_DESIGN) - (_listed_panel_routes() - _guarded_routes())
    assert not stale, f"Drop these from UNGUARDED_BY_DESIGN, they are guarded or gone: {stale}"
