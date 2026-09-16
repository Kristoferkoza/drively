"""L26-RUN-05 slice 1/2: the five panel lists the office lives in, guarded against N+1.

Deliberately **not** a ceiling on the number of queries. A fixed budget breaks on
every legitimate change - one more `select_related` and somebody edits the number
without reading why it moved - so it stops meaning anything within a month.

What is asserted instead is the property N+1 actually violates: **the query count
must not grow when the data does.** The same request is served twice, once over a
small dataset and once over a doubled one, and the two counts have to match. A
loop that fetches a row per result shows up immediately and cannot be silenced by
editing a constant, and a refactor that legitimately adds one join stays green.

Failures name the endpoint, because "queries went up" is not actionable and
"GET .../students/ went from 12 to 47 when the rows doubled" is.
"""

from datetime import date, timedelta

import pytest
from django.db import connection
from django.test import override_settings
from django.test.utils import CaptureQueriesContext
from django.utils import timezone
from rest_framework.test import APIClient

from apps.payments.choices import CheckoutSessionStatus, PaymentProvider
from apps.payments.models import PaymentCheckoutSession, PaymentProduct
from apps.schools.models import (
    CandidateProfile,
    CandidateProfileStatus,
    CourseEnrollment,
    CourseRequirementStatus,
    DrivingLessonStatus,
    SchoolCourseOffer,
    SchoolStaffMembership,
    SchoolVehicle,
    TheoryAttendance,
    TheoryAttendanceStatus,
    TheorySession,
)
from apps.schools.permissions import INSTRUCTOR_WORK_PERMISSIONS, OWNER_WORK_PERMISSIONS
from apps.schools.services.documents import ensure_school_course_documents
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


@pytest.fixture()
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
    """Serve the request once and report how many queries it took.

    `captured_queries` is a property that slices the connection log when it is
    read, so the count has to be taken before anything clears that log. Read
    after a `reset_queries()` it returns zero, and a guard that always measures
    zero is a guard that always passes.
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
    """Courses plus the placeholder rows their creating path would have left.

    QA-49 moved that creation off the read path, so the list no longer fills a
    school it is asked about. Seeding the rows here is what keeps this test
    measuring anything: over courses with no documents at all the list has
    nothing to serialize and any N+1 in the serializer stays invisible.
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
    """A roster import accepts any category code, and a course whose code is
    not in the catalog used to cost the catalog lookup per course: "not in the
    catalog" has to count as resolved, or the N+1 comes back for exactly the
    courses an import brings in."""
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
    """Schools a stranger can actually find.

    An offer is not decoration here: the search joins on active course offers,
    so a school without one never reaches the result set and a guard built from
    bare schools measures an empty list twice.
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
    """The marketplace's front door (L26-RUN-07).

    Not a panel list, and here on purpose: it is the one route every visitor
    pays for before seeing anything else, and it was measured at 103 queries for
    10 results.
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
    """QA-PERF-001. The growth dimension here is offers on one school, not
    schools in the result set: 3 queries per offer (offers, variants,
    theory options), each fetched once through the prefetch and again
    through the serializer's filtered call."""

    school = create_school("OSK Zapytania Profil")
    _add_offers(school, BASE_ROWS)

    _assert_no_growth(
        APIClient(),
        f"/api/v1/schools/public/by-slug/{school.slug}/",
        lambda: _add_offers(school, BASE_ROWS, offset=BASE_ROWS),
        "profil szkoły",
    )


def _add_waiting_students(school, count, offset=0):
    """Learners queuing for an instructor of their own, on a course with no offer.

    Both dimensions grow together on purpose. The row's estimate reads its
    instructor's whole queue and workload, and the queue tiles read the same per
    instructor, so a per-instructor query shows up here as well as a per-row one.
    A course without an offer is the one that still costs a catalog lookup.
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
    """QA-92. Three queries per waiting learner (the queue, the older half of it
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
    """QA-92. The register is the whole book rather than a page, so a query per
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
    """QA-92. `scheduledBackdatedByName` reads a user the list never joined, so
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
