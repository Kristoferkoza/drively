"""L26-SEC-07: the database refuses rows the request never proved it may read.

Two halves, and the second is the one that earns its keep. Row level security
fails silently by nature, a policy that is too tight returns an empty list, not
an error, so every test that proves the floor holds is paired with one proving
a path that must still work still works.

The fast lane is SQLite, which has no policies at all. These only run against
PostgreSQL.
"""

from datetime import date, timedelta

import pytest
from django.conf import settings
from django.core.files.uploadedfile import SimpleUploadedFile
from django.db import ProgrammingError, connection, transaction
from django.http import HttpResponse
from django.utils import timezone
from rest_framework.test import APIClient

from apps.common.db_scope import (
    RESTRICTED_ROLE,
    RowLevelSecurityMiddleware,
    enter_restricted_role,
    global_scope,
    leave_restricted_role,
    set_current_school,
    set_current_user,
)
from apps.schools.models import (
    CourseChatMessage,
    CourseDocument,
    CourseDocumentAttachment,
    CourseDocumentStatus,
    CourseDocumentType,
    CourseEnrollment,
    SchoolStaffMembership,
    StudentLead,
)
from apps.schools.permissions import MANAGER_WORK_PERMISSIONS
from apps.schools.services.document_retention import purge_expired_document_attachments
from tests.helpers.schools import create_school, create_user, get_category

pytestmark = [
    pytest.mark.django_db,
    pytest.mark.skipif(
        connection.vendor != "postgresql",
        reason="Row level security does not exist on the SQLite fast lane.",
    ),
]


class World:
    """One student enrolled in two schools, with paperwork and a message in each.

    The double enrollment is the point: a student belongs to whole schools at a
    time, so no single school setting can describe what they may read.
    """

    def __init__(self):
        self.school_a = create_school("OSK A")
        self.school_b = create_school("OSK B")
        self.student = create_user("rls-student@example.com")
        self.enrollment_a = self._enrollment(self.school_a)
        self.enrollment_b = self._enrollment(self.school_b)
        self.document_a = self._document(self.enrollment_a)
        self.document_b = self._document(self.enrollment_b)
        self.attachment_a = self._attachment(self.document_a)
        self.message_a = CourseChatMessage.objects.create(
            enrollment=self.enrollment_a,
            sender=self.student,
            body="Dzień dobry, kiedy mogę odebrać PKK?",
        )
        self.lead_a = self._lead(self.school_a, "Kandydat A")
        self.lead_b = self._lead(self.school_b, "Kandydat B")
        self.message_b = CourseChatMessage.objects.create(
            enrollment=self.enrollment_b,
            sender=self.student,
            body="Czy termin egzaminu jest już znany?",
        )

    def _enrollment(self, school):
        return CourseEnrollment.objects.create(
            user=self.student,
            school=school,
            category="B",
            course_label="Standardowy",
            status="ACTIVE",
            started_at=date(2026, 1, 10),
            practice_required=30,
        )

    @staticmethod
    def _lead(school, name):
        with global_scope():
            return StudentLead.objects.create(
                school=school,
                category=get_category("B"),
                name=name,
                phone="+48 500 100 200",
            )

    @staticmethod
    def _document(enrollment):
        return CourseDocument.objects.create(
            enrollment=enrollment,
            type=CourseDocumentType.PKK,
            status=CourseDocumentStatus.RECEIVED,
        )

    @staticmethod
    def _attachment(document):
        return CourseDocumentAttachment.objects.create(
            document=document,
            file=SimpleUploadedFile("pkk.pdf", b"%PDF-1.4 skan", "application/pdf"),
            original_filename="pkk.pdf",
            content_type="application/pdf",
            size=13,
        )

    def manager_client(self, school, email):
        user = create_user(email)
        SchoolStaffMembership.objects.create(
            user=user,
            school=school,
            permissions=MANAGER_WORK_PERMISSIONS,
        )
        client = APIClient()
        client.force_authenticate(user=user)
        return client

    def student_client(self):
        client = APIClient()
        client.force_authenticate(user=self.student)
        return client


@pytest.fixture
def world():
    return World()


@pytest.fixture
def restricted():
    """Query the way a request does: as the role the policies actually bind.

    Fixture teardown rather than a plain call, so a failing assertion cannot
    strand the connection in the restricted role and take the next test with it.
    """
    enter_restricted_role()
    yield
    leave_restricted_role()


# --- the floor is actually switched on -------------------------------------


def test_an_api_request_runs_as_the_restricted_role(rf):
    """Everything else here proves the policies work. This proves they apply.

    Without it the whole file still passes with the middleware deleted: the
    policy tests enter the role themselves and the API tests are held up by the
    ORM's own filtering. Losing the floor would be silent.
    """
    seen = {}

    def view(request):
        with connection.cursor() as cursor:
            cursor.execute("SELECT current_user")
            seen[request.path_info] = cursor.fetchone()[0]
        return HttpResponse()

    middleware = RowLevelSecurityMiddleware(view)
    middleware(rf.get("/api/v1/schools/search/"))
    middleware(rf.get("/admin/"))

    assert seen["/api/v1/schools/search/"] == RESTRICTED_ROLE
    # The admin reads across schools by design and must stay the owner.
    assert seen["/admin/"] != RESTRICTED_ROLE


def test_the_middleware_is_installed():
    """One deleted settings line is the difference between a floor and none."""
    assert "apps.common.db_scope.RowLevelSecurityMiddleware" in settings.MIDDLEWARE


# --- the floor holds -------------------------------------------------------


def test_without_a_scope_nothing_is_readable(world, restricted):
    """Unscoped means empty, not everything. This is the whole inversion."""
    assert CourseDocument.objects.count() == 0
    assert CourseDocumentAttachment.objects.count() == 0
    assert CourseChatMessage.objects.count() == 0


def test_a_forgotten_school_filter_cannot_leak_another_school(world, restricted):
    """The bug the floor exists for: a query with no `.filter(school=...)`."""
    set_current_school(world.school_a.id)

    assert list(CourseDocument.objects.values_list("id", flat=True)) == [world.document_a.id]
    assert list(CourseChatMessage.objects.values_list("id", flat=True)) == [world.message_a.id]
    assert list(CourseDocumentAttachment.objects.values_list("id", flat=True)) == [
        world.attachment_a.id
    ]


def test_raw_sql_cannot_step_around_the_floor(world, restricted):
    """The point of a floor below the ORM: leaving the ORM does not lift it.

    L26-SEC-01 asks for this explicitly. The backend has no `raw()` today, so
    the query here is written by hand, the claim being pinned is that adding
    one later would not open a way out.
    """
    set_current_school(world.school_a.id)

    with connection.cursor() as cursor:
        cursor.execute("SELECT count(*) FROM schools_coursedocument")
        visible = cursor.fetchone()[0]

    assert visible == 1


def test_an_attachment_follows_the_scope_of_its_document(world, restricted):
    """Attachments carry no enrollment of their own, the scan is two hops out."""
    set_current_school(world.school_b.id)

    assert CourseDocumentAttachment.objects.count() == 0


def test_a_write_outside_the_scope_is_refused(world, restricted):
    set_current_school(world.school_a.id)

    with pytest.raises(ProgrammingError), transaction.atomic():
        CourseChatMessage.objects.create(
            enrollment=world.enrollment_b,
            sender=world.student,
            body="Wiadomość wstrzyknięta do cudzej szkoły.",
        )


# --- and the paths that must still work, still work ------------------------


def test_a_student_reads_their_own_paperwork_in_every_school(world, restricted):
    """One school setting could never express this, which is why there are two."""
    set_current_user(world.student.pk)

    assert set(CourseDocument.objects.values_list("id", flat=True)) == {
        world.document_a.id,
        world.document_b.id,
    }
    assert set(CourseChatMessage.objects.values_list("id", flat=True)) == {
        world.message_a.id,
        world.message_b.id,
    }


def test_the_staff_document_list_still_returns_its_own_school(world):
    client = world.manager_client(world.school_a, "rls-manager-a@example.com")

    response = client.get(f"/api/v1/schools/memberships/{world.school_a.uuid}/documents/")

    assert response.status_code == 200
    body = response.content.decode()
    assert str(world.document_a.uuid) in body
    assert str(world.document_b.uuid) not in body


def test_staff_can_still_change_a_document_status(world):
    client = world.manager_client(world.school_a, "rls-manager-patch@example.com")

    response = client.patch(
        f"/api/v1/schools/memberships/{world.school_a.uuid}/documents/{world.document_a.uuid}/",
        {"status": CourseDocumentStatus.ACCEPTED, "note": ""},
        format="json",
    )

    assert response.status_code == 200
    world.document_a.refresh_from_db()
    assert world.document_a.status == CourseDocumentStatus.ACCEPTED


def test_a_student_still_reads_the_readiness_of_both_courses(world):
    client = world.student_client()

    for enrollment, document in (
        (world.enrollment_a, world.document_a),
        (world.enrollment_b, world.document_b),
    ):
        response = client.get(f"/api/v1/schools/my-courses/{enrollment.uuid}/readiness/")

        assert response.status_code == 200
        assert str(document.uuid) in response.content.decode()


def test_a_student_still_sends_and_reads_chat_in_both_schools(world):
    client = world.student_client()

    for enrollment in (world.enrollment_a, world.enrollment_b):
        sent = client.post(
            f"/api/v1/schools/my-courses/{enrollment.uuid}/chat/messages/",
            {"body": "Dzień dobry, mam pytanie o termin."},
            format="json",
        )
        assert sent.status_code == 201

        thread = client.get(f"/api/v1/schools/my-courses/{enrollment.uuid}/chat/")
        assert thread.status_code == 200
        assert len(thread.json()["messages"]) == 2


def test_the_staff_chat_inbox_still_lists_its_threads(world):
    client = world.manager_client(world.school_a, "rls-manager-chat@example.com")

    response = client.get(f"/api/v1/schools/memberships/{world.school_a.uuid}/chat/threads/")

    assert response.status_code == 200
    threads = response.json()["threads"]
    assert [thread["enrollmentUuid"] for thread in threads] == [str(world.enrollment_a.uuid)]


def test_retention_still_purges_across_every_school(world, settings, tmp_path):
    """The audit's loudest silent failure: a purge that quietly deletes nothing.

    Retention runs as a management command, which never enters the restricted
    role, so it still reads every school, and the scans still expire.
    """
    settings.MEDIA_ROOT = tmp_path
    attachment_b = World._attachment(world.document_b)
    expired = timezone.now() - timedelta(days=31 * 30)
    CourseDocumentAttachment.objects.update(created_at=expired)
    CourseEnrollment.objects.update(status="COMPLETED")

    assert purge_expired_document_attachments() == 2
    assert not CourseDocumentAttachment.objects.filter(
        pk__in=[world.attachment_a.pk, attachment_b.pk]
    ).exists()


# --- L26-SEC-09 slice 2/3: learner inquiries ------------------------------


def test_a_forgotten_school_filter_cannot_leak_another_schools_inquiries(world, restricted):
    """The finding of the 2026-08-01 audit, now with a floor under it.

    The inquiry table holds a name, a phone number and free text written by
    somebody who is not a customer of anybody yet. It was created after the
    migration that grants the application role every future table, so it sat
    outside the floor by existing.
    """
    set_current_school(world.school_a.id)

    assert list(StudentLead.objects.values_list("id", flat=True)) == [world.lead_a.id]


def test_inquiries_are_unreadable_without_a_scope(world, restricted):
    assert StudentLead.objects.count() == 0


def test_an_inquiry_cannot_be_written_into_another_school(world, restricted):
    """The public form declares the school it writes to, and only that one.

    Without the declaration the insert is refused, which is what makes the write
    side of the policy a rule the endpoint satisfies rather than a wall.
    """
    set_current_school(world.school_a.id)

    # The refused insert is wrapped, because a failed statement poisons the
    # surrounding transaction and every later query in this test would raise for
    # the wrong reason.
    with pytest.raises(ProgrammingError), transaction.atomic():
        StudentLead.objects.create(
            school=world.school_b,
            category=get_category("B"),
            name="Kandydat obcej szkoły",
            phone="+48 500 100 300",
        )
