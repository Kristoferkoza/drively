"""Analytics counts what the reader may see, not what the school has.

Every report in this module used to filter by school alone. A member scoped to
one branch, or to their own rows, read the whole school's revenue and
receivables from here, which is the reading the managerial report already
refuses them. Seven surfaces asked the same question and none of them asked it,
so the rule is one rule (``selectors/analytics_scope``) and these are its cases.

The discovery funnel is the one surface that refuses instead of narrowing, and
the last test says why: it counts sessions on the school's public profile, which
belong to no branch and no instructor, so narrowing the sale at the bottom while
the views at the top stayed school-wide would divide by the wrong number.
"""

from datetime import timedelta
from decimal import Decimal

import pytest
from django.utils import timezone

from apps.schools.models import (
    Branch,
    CourseEnrollment,
    CourseInstallment,
    CoursePayment,
    CoursePaymentStatus,
    StudentLead,
)
from apps.schools.models.choices import SchoolStaffDataScope
from apps.schools.permissions import MANAGER_WORK_PERMISSIONS, OWNER_WORK_PERMISSIONS
from apps.schools.selectors.analytics import build_school_analytics
from apps.schools.selectors.dashboard.finances import get_school_dashboard_finances
from apps.schools.selectors.receivables_aging import build_receivables_aging
from apps.schools.selectors.student_pipeline import build_student_pipeline
from apps.schools.selectors.training_funnel import build_training_funnel
from tests.helpers.api import authenticated_client
from tests.helpers.schools import create_membership, create_school, create_user, get_category

pytestmark = pytest.mark.django_db


def _member(school, email, *, scope, branches=(), instructor_of=()):
    membership = create_membership(
        create_user(email),
        school,
        OWNER_WORK_PERMISSIONS,
        data_scope=scope,
    )
    membership.branches.set(branches)
    for enrollment in instructor_of:
        enrollment.assigned_instructor = membership
        enrollment.save(update_fields=["assigned_instructor", "updated_at"])
    return membership


def _enrollment(school, *, branch=None, owed=0):
    enrollment = CourseEnrollment.objects.create(
        school=school,
        user=create_user(f"learner-{CourseEnrollment.objects.count()}@example.com"),
        branch=branch,
        status="ACTIVE",
        practice_required=Decimal("30.00"),
        practice_done=Decimal("10.00"),
        started_at=timezone.now() - timedelta(days=7),
    )
    if owed:
        CourseInstallment.objects.create(
            enrollment=enrollment,
            amount=owed,
            due_on=timezone.localdate() - timedelta(days=30),
        )
    return enrollment


def _payment(enrollment, amount):
    return CoursePayment.objects.create(
        enrollment=enrollment,
        user=enrollment.user,
        provider_reference=f"scope-test-{enrollment.pk}",
        amount=amount,
        refunded_amount=0,
        status=CoursePaymentStatus.SUCCEEDED,
        paid_at=timezone.now(),
    )


def _revenue(membership):
    return sum(
        month["revenue"]
        for month in get_school_dashboard_finances(membership, membership.permissions)
    )


def _step(payload, code):
    return next(item["people"] for item in payload["steps"] if item["step"] == code)


def _enrolled_step(payload):
    return _step(payload, "ENROLLED")


def _pipeline_total(payload):
    return sum(stage["count"] for stage in payload["stages"])


@pytest.fixture()
def two_branches():
    school = create_school("OSK Zasięg")
    here = Branch.objects.create(school=school, name="Kazimierz")
    elsewhere = Branch.objects.create(school=school, name="Podgórze")
    return school, here, elsewhere


def test_a_branch_member_counts_their_branches_and_no_others(two_branches):
    school, here, elsewhere = two_branches
    _enrollment(school, branch=here, owed=400)
    _enrollment(school, branch=elsewhere, owed=900)

    scoped = _member(
        school, "branch-reader@example.com", scope=SchoolStaffDataScope.BRANCHES, branches=[here]
    )
    school_wide = _member(school, "wide-reader@example.com", scope=SchoolStaffDataScope.SCHOOL)

    assert build_school_analytics(scoped)["activeStudentCount"] == 1
    assert build_school_analytics(school_wide)["activeStudentCount"] == 2
    assert build_receivables_aging(scoped)["totalAmount"] == 400
    assert build_receivables_aging(school_wide)["totalAmount"] == 1300


def test_an_own_scoped_member_counts_only_their_own(two_branches):
    school, here, elsewhere = two_branches
    mine = _enrollment(school, branch=here, owed=400)
    _enrollment(school, branch=elsewhere, owed=900)

    scoped = _member(
        school,
        "own-reader@example.com",
        scope=SchoolStaffDataScope.OWN,
        instructor_of=[mine],
    )

    assert build_school_analytics(scoped)["activeStudentCount"] == 1
    assert build_receivables_aging(scoped)["totalAmount"] == 400


def test_a_member_who_owns_nothing_counts_nothing(two_branches):
    """The engine fails closed: an empty reach matches no rows rather than all.

    This is the case a wrong default would silently turn back into the whole
    school, which is what these reports did before.
    """
    school, here, elsewhere = two_branches
    _enrollment(school, branch=here, owed=400)
    _enrollment(school, branch=elsewhere, owed=900)

    stranger = _member(school, "owns-nothing@example.com", scope=SchoolStaffDataScope.OWN)

    assert build_school_analytics(stranger)["activeStudentCount"] == 0
    assert build_receivables_aging(stranger)["totalAmount"] == 0


def test_two_reaches_of_one_school_are_not_served_each_others_cache(two_branches):
    """The payload is cached, so the reach has to be part of the key.

    Without it the first reader through fills the cache and the next one is
    handed their numbers, which is an authorization leak wearing a performance
    feature's clothes.
    """
    school, here, elsewhere = two_branches
    _enrollment(school, branch=here)
    _enrollment(school, branch=elsewhere)

    school_wide = _member(school, "cache-wide@example.com", scope=SchoolStaffDataScope.SCHOOL)
    scoped = _member(
        school, "cache-branch@example.com", scope=SchoolStaffDataScope.BRANCHES, branches=[here]
    )

    # School-wide first, so a key that ignored the reach would serve its payload
    # to the narrower reader below.
    assert build_school_analytics(school_wide)["activeStudentCount"] == 2
    assert build_school_analytics(scoped)["activeStudentCount"] == 1


def test_the_discovery_funnel_refuses_a_narrowed_reader_rather_than_misreporting(two_branches):
    school, here, _elsewhere = two_branches
    scoped = create_membership(
        create_user("funnel-branch@example.com"),
        school,
        MANAGER_WORK_PERMISSIONS,
        data_scope=SchoolStaffDataScope.BRANCHES,
    )
    scoped.branches.set([here])

    response = authenticated_client(scoped.user).get(
        f"/api/v1/schools/memberships/{school.uuid}/analytics/funnel/"
    )

    assert response.status_code == 403
    assert "publiczny profil" in response.json()["detail"]


def test_the_discovery_funnel_still_answers_a_school_wide_reader(two_branches):
    school, _here, _elsewhere = two_branches
    school_wide = create_membership(
        create_user("funnel-wide@example.com"),
        school,
        MANAGER_WORK_PERMISSIONS,
        data_scope=SchoolStaffDataScope.SCHOOL,
    )

    response = authenticated_client(school_wide.user).get(
        f"/api/v1/schools/memberships/{school.uuid}/analytics/funnel/"
    )

    assert response.status_code == 200


def test_the_dashboard_revenue_chart_counts_only_the_readers_money(two_branches):
    """The chart the row names first, and the one a branch member opens daily."""
    school, here, elsewhere = two_branches
    mine = _enrollment(school, branch=here)
    theirs = _enrollment(school, branch=elsewhere)
    _payment(mine, 500)
    _payment(theirs, 900)

    scoped = _member(
        school, "chart-branch@example.com", scope=SchoolStaffDataScope.BRANCHES, branches=[here]
    )
    school_wide = _member(school, "chart-wide@example.com", scope=SchoolStaffDataScope.SCHOOL)

    assert _revenue(scoped) == 500
    assert _revenue(school_wide) == 1400


def test_the_training_funnel_follows_only_the_readers_cohort(two_branches):
    school, here, elsewhere = two_branches
    _enrollment(school, branch=here)
    _enrollment(school, branch=elsewhere)

    scoped = _member(
        school, "cohort-branch@example.com", scope=SchoolStaffDataScope.BRANCHES, branches=[here]
    )
    school_wide = _member(school, "cohort-wide@example.com", scope=SchoolStaffDataScope.SCHOOL)

    assert _enrolled_step(build_training_funnel(scoped)) == 1
    assert _enrolled_step(build_training_funnel(school_wide)) == 2


def test_an_own_scoped_reader_is_told_of_no_inquiries_rather_than_the_schools(two_branches):
    """Nobody owns an inquiry, so the one step that cannot be narrowed reads
    zero rather than the whole school beside a narrowed cohort."""
    school, here, _elsewhere = two_branches
    StudentLead.objects.create(
        school=school,
        branch=here,
        category=get_category("B"),
        name="Zofia",
        phone="+48 500 100 200",
    )

    scoped = _member(school, "inquiry-own@example.com", scope=SchoolStaffDataScope.OWN)
    school_wide = _member(school, "inquiry-wide@example.com", scope=SchoolStaffDataScope.SCHOOL)

    assert _step(build_training_funnel(scoped), "INQUIRY") == 0
    assert _step(build_training_funnel(school_wide), "INQUIRY") == 1


def test_the_student_pipeline_counts_only_the_readers_courses(two_branches):
    school, here, elsewhere = two_branches
    _enrollment(school, branch=here)
    _enrollment(school, branch=elsewhere)

    scoped = _member(
        school, "pipe-branch@example.com", scope=SchoolStaffDataScope.BRANCHES, branches=[here]
    )
    school_wide = _member(school, "pipe-wide@example.com", scope=SchoolStaffDataScope.SCHOOL)

    assert _pipeline_total(build_student_pipeline(scoped)) == 1
    assert _pipeline_total(build_student_pipeline(school_wide)) == 2


def test_narrowing_a_reader_does_not_leave_their_wider_numbers_in_the_cache(two_branches):
    """A downgrade keeps the membership id, so the id alone is not the key.

    Without the scope and the branches in it, a member moved from the whole
    school to one branch would keep reading the school for the rest of the
    window."""
    school, here, elsewhere = two_branches
    _enrollment(school, branch=here)
    _enrollment(school, branch=elsewhere)

    member = _member(
        school,
        "downgraded@example.com",
        scope=SchoolStaffDataScope.BRANCHES,
        branches=[here, elsewhere],
    )
    assert build_school_analytics(member)["activeStudentCount"] == 2

    member.branches.set([here])
    assert build_school_analytics(member)["activeStudentCount"] == 1
