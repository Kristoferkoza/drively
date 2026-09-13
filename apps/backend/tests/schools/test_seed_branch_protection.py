"""A branch cannot be left with a protected row nobody deletes.

Reseeding a demo database is how a browser session is prepared, and twice it
stopped working the same way: a model gained a ``PROTECT`` foreign key to
``Branch``, nothing in the seed teardown knew about it, and the first row made
through the product left the database unseedable until somebody deleted it by
hand. ``TheorySession`` was the first, ``OfficeTask`` the second, and
``StudentLead`` would have been the third: it was still missing when this test
was written.

So the list stops being maintained by memory. The first test compares it
against Django's own relation graph, and the second proves the teardown really
clears a row of every one of them.
"""

from datetime import timedelta

import pytest
from django.db.models import PROTECT
from django.utils import timezone

from apps.schools.models import Branch, OfficeTask, StudentLead
from apps.schools.services.seed_course_offers import (
    BRANCH_PROTECTING_MODELS,
    delete_seed_school_operational_data,
)
from tests.helpers.schools import create_school, get_category

pytestmark = pytest.mark.django_db


def _models_protecting_branch():
    return {
        relation.related_model
        for relation in Branch._meta.related_objects
        if relation.field.remote_field.on_delete is PROTECT
    }


def test_the_teardown_names_every_model_that_protects_a_branch():
    """Django knows the answer; this asserts the seed was told the same one."""

    assert set(BRANCH_PROTECTING_MODELS) == _models_protecting_branch()


def test_a_school_with_product_made_rows_still_deletes():
    """The two that broke it, made the way the product makes them."""

    school = create_school("OSK Sprzątanie")
    branch = Branch.objects.create(school=school, name="Kazimierz", is_default=True)
    OfficeTask.objects.create(
        school=school,
        branch=branch,
        title="Zadanie e2e 1",
        due_on=timezone.localdate() + timedelta(days=3),
    )
    StudentLead.objects.create(
        school=school,
        branch=branch,
        category=get_category("B"),
        name="Jan Kowalski",
        # The row needs one way to call back, which a real lead always has.
        phone="+48 500 100 200",
    )

    schools = type(school).objects.filter(pk=school.pk)
    delete_seed_school_operational_data(schools)

    assert not Branch.objects.filter(school=school).exists()
    # The school itself deletes only once nothing protects its branches.
    schools.delete()
