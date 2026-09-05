"""The floor is exactly the set of policies, and every policy is proved, not listed.

Two tests that used to be missing, found by the audit of 2026-09-05.

``test_tenant_floor_coverage.py`` counts a model as covered when it carries a
``TenantScopedManager`` *or* a policy. The manager is inert inside a request:
the middleware declares ``global_scope()`` for every request, so the manager
lets every query through and only the policy decides. A table with the manager
and no policy therefore reads as "covered" while a request reads all of it.
The first test here makes the manager imply the policy.

Five of the thirteen policies had no test reading the table under the
restricted role. ``pg_policies`` says a policy exists; only a query says what it
hides. A policy written as ``USING (true)`` would have passed every existing
test. The second test builds a row in two schools for each of those tables and
reads them the way a request does.

PostgreSQL only: the fast lane has no roles and no policies.
"""

from datetime import date, timedelta

import pytest
from django.apps import apps
from django.db import connection
from django.utils import timezone

from apps.common.db_scope import (
    TenantScopedManager,
    enter_restricted_role,
    leave_restricted_role,
    set_current_school,
    set_current_user,
)
from apps.schools.models import (
    CourseEnrollment,
    CourseInstallment,
    GeneratedDocumentSnapshot,
    TheoryAttendance,
    TheorySession,
    TrainingCompletionCertificate,
    TrainingCompletionCertificateRefusal,
)
from tests.helpers.schools import create_school, create_user

pytestmark = [
    pytest.mark.django_db,
    pytest.mark.skipif(
        connection.vendor != "postgresql",
        reason="Row level security does not exist on the SQLite fast lane.",
    ),
]

# The one table allowed to carry the manager without a policy. A B2B lead is a
# school asking to join the platform: read by the operator, written by the
# public form, and it holds no tenant's rows, so a policy keyed on a school
# would be wrong rather than strict. The manager still stops a command from
# reading the whole table by forgetting.
MANAGER_WITHOUT_POLICY = frozenset({"schools_schoollead"})

# Named here as well as in docs/development/permissions.md, which quotes the
# number. When this set changes, the document changes in the same commit.
TABLES_UNDER_ROW_LEVEL_SECURITY = frozenset(
    {
        "schools_candidateprofile",
        "schools_coursechatmessage",
        "schools_coursedocument",
        "schools_coursedocumentattachment",
        "schools_courseenrollment",
        "schools_courseinstallment",
        "schools_generateddocumentsnapshot",
        "schools_officetask",
        "schools_schoolstaffmembership",
        "schools_studentlead",
        "schools_theoryattendance",
        "schools_trainingcompletioncertificate",
        "schools_trainingcompletioncertificaterefusal",
    }
)


def _policied_tables():
    with connection.cursor() as cursor:
        cursor.execute("SELECT DISTINCT tablename FROM pg_policies WHERE schemaname = 'public'")
        return {row[0] for row in cursor.fetchall()}


def test_the_floor_is_exactly_the_documented_set_of_tables():
    assert _policied_tables() == TABLES_UNDER_ROW_LEVEL_SECURITY


def test_a_scoped_manager_always_comes_with_a_policy():
    """Inside a request only the policy decides, so a manager alone is not a floor."""
    managed = {
        model._meta.db_table
        for model in apps.get_models()
        if isinstance(model._default_manager, TenantScopedManager)
    }

    without_policy = sorted(managed - _policied_tables() - MANAGER_WITHOUT_POLICY)

    assert not without_policy, (
        f"These tables carry TenantScopedManager and no row level security policy: "
        f"{without_policy}. The manager guards commands, not requests; add the policy."
    )


class World:
    """One student enrolled in two schools, with a row of each table in each."""

    def __init__(self):
        self.school_a = create_school("OSK Podłoga A")
        self.school_b = create_school("OSK Podłoga B")
        self.student = create_user("floor-student@example.com")
        self.staff = create_user("floor-staff@example.com")
        self.enrollment_a = self._enrollment(self.school_a)
        self.enrollment_b = self._enrollment(self.school_b)
        self.rows = {
            CourseInstallment: (
                self._installment(self.enrollment_a),
                self._installment(self.enrollment_b),
            ),
            GeneratedDocumentSnapshot: (
                self._snapshot(self.enrollment_a),
                self._snapshot(self.enrollment_b),
            ),
            TheoryAttendance: (
                self._attendance(self.school_a, self.enrollment_a),
                self._attendance(self.school_b, self.enrollment_b),
            ),
            TrainingCompletionCertificate: (
                self._certificate(self.school_a, self.enrollment_a),
                self._certificate(self.school_b, self.enrollment_b),
            ),
            TrainingCompletionCertificateRefusal: (
                self._refusal(self.school_a, self.enrollment_a),
                self._refusal(self.school_b, self.enrollment_b),
            ),
        }

    def _enrollment(self, school):
        return CourseEnrollment.objects.create(
            user=self.student,
            school=school,
            category="B",
            course_label="Standardowy",
            status="ACTIVE",
            started_at=date(2026, 1, 10),
        )

    @staticmethod
    def _installment(enrollment):
        return CourseInstallment.objects.create(
            enrollment=enrollment, amount=500, due_on=date(2026, 2, 1)
        )

    @staticmethod
    def _snapshot(enrollment):
        return GeneratedDocumentSnapshot.objects.create(
            enrollment=enrollment, kind="contract", payload_hash="0" * 64
        )

    def _attendance(self, school, enrollment):
        starts_at = timezone.now() - timedelta(days=1)
        session = TheorySession.objects.create(
            school=school,
            topic="Znaki drogowe",
            location="Sala 1",
            starts_at=starts_at,
            ends_at=starts_at + timedelta(hours=2),
        )
        return TheoryAttendance.objects.create(session=session, enrollment=enrollment)

    def _certificate(self, school, enrollment):
        return TrainingCompletionCertificate.objects.create(
            enrollment=enrollment,
            school=school,
            number=f"1/{school.pk}",
            issued_at=timezone.now(),
            issued_by=self.staff,
        )

    def _refusal(self, school, enrollment):
        return TrainingCompletionCertificateRefusal.objects.create(
            enrollment=enrollment,
            school=school,
            requested_by=self.staff,
            missing_requirements=["theory"],
        )


@pytest.fixture
def world():
    return World()


@pytest.fixture
def restricted():
    enter_restricted_role()
    yield
    leave_restricted_role()


_MODELS = (
    CourseInstallment,
    GeneratedDocumentSnapshot,
    TheoryAttendance,
    TrainingCompletionCertificate,
    TrainingCompletionCertificateRefusal,
)


@pytest.mark.parametrize("model", _MODELS, ids=lambda model: model._meta.db_table)
def test_without_a_scope_the_table_is_empty(world, model, restricted):
    assert model.objects.count() == 0


@pytest.mark.parametrize("model", _MODELS, ids=lambda model: model._meta.db_table)
def test_a_school_reads_its_own_row_and_not_the_other_schools(world, model, restricted):
    row_a, _row_b = world.rows[model]
    set_current_school(world.school_a.id)

    assert list(model.objects.values_list("id", flat=True)) == [row_a.id]


@pytest.mark.parametrize("model", _MODELS, ids=lambda model: model._meta.db_table)
def test_the_learner_reads_their_rows_in_both_schools(world, model, restricted):
    """The paired half: a policy that is too tight fails silently, so proving
    the deny is only half the evidence."""
    row_a, row_b = world.rows[model]
    set_current_user(world.student.pk)

    assert set(model.objects.values_list("id", flat=True)) == {row_a.id, row_b.id}
