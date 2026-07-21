from datetime import time

import pytest

from apps.common.demo_seed.registry import (
    clear_scenario_model,
    count_scenario,
    count_scenario_by_model,
    delete_scenario,
    iter_scenario_objects,
    register,
)
from apps.common.models import DemoSeedRecord
from apps.schools.models import DrivingSchool, InstructorAvailabilitySlot
from tests.helpers.schools import create_school

pytestmark = pytest.mark.django_db


def test_register_two_scenarios_are_independent():
    school_a = create_school("OSK Scenariusz A")
    school_b = create_school("OSK Scenariusz B")

    register("demo:school:a", school_a)
    register("demo:school:b", school_b)

    assert count_scenario("demo:school:a") == 1
    assert count_scenario("demo:school:b") == 1
    assert list(iter_scenario_objects("demo:school:a")) == [school_a]
    assert list(iter_scenario_objects("demo:school:b")) == [school_b]


def test_register_same_object_same_scenario_is_idempotent():
    school = create_school("OSK Idempotent")

    register("demo:school:repeat", school)
    register("demo:school:repeat", school)

    assert count_scenario("demo:school:repeat") == 1
    assert DemoSeedRecord.objects.count() == 1


def test_register_same_object_new_scenario_moves_the_record():
    school = create_school("OSK Przeniesiona")

    register("demo:school:one", school)
    register("demo:school:two", school)

    assert count_scenario("demo:school:one") == 0
    assert count_scenario("demo:school:two") == 1
    assert DemoSeedRecord.objects.count() == 1


def test_delete_scenario_only_affects_its_own_scenario():
    school_a = create_school("OSK Do usuniecia")
    school_b = create_school("OSK Do zachowania")
    register("demo:school:cleanup-a", school_a)
    register("demo:school:cleanup-b", school_b)

    deleted_count = delete_scenario("demo:school:cleanup-a")

    assert deleted_count == 1
    assert count_scenario("demo:school:cleanup-a") == 0
    assert count_scenario("demo:school:cleanup-b") == 1
    assert not DrivingSchool.objects.filter(pk=school_a.pk).exists()
    assert DrivingSchool.objects.filter(pk=school_b.pk).exists()


def test_stale_registry_row_is_skipped_gracefully():
    school = create_school("OSK Osierocona")
    register("demo:school:stale", school)

    DrivingSchool.objects.filter(pk=school.pk).delete()

    assert list(iter_scenario_objects("demo:school:stale")) == []
    assert delete_scenario("demo:school:stale") == 0
    assert count_scenario("demo:school:stale") == 0


def test_counts_exclude_orphaned_registry_rows():
    """A re-seed drops and recreates objects with new PKs, orphaning the old
    registry rows. Counting must ignore the dead targets (so the operator
    summary does not double on repeated runs) even though the rows remain."""
    school = create_school("OSK Licznik Osierocony")
    register("demo:school:orphan-count", school)

    assert count_scenario("demo:school:orphan-count") == 1
    assert count_scenario_by_model("demo:school:orphan-count", DrivingSchool) == 1

    DrivingSchool.objects.filter(pk=school.pk).delete()

    assert count_scenario("demo:school:orphan-count") == 0
    assert count_scenario_by_model("demo:school:orphan-count", DrivingSchool) == 0
    # The row itself is still there - counting just skips the gone target.
    assert DemoSeedRecord.objects.filter(scenario_key="demo:school:orphan-count").count() == 1


def test_clear_scenario_model_removes_only_matching_scenario_and_model():
    school_a1 = create_school("OSK Model A1")
    school_a2 = create_school("OSK Model A2")
    school_a_other = create_school("OSK Model A Inny")
    slot = InstructorAvailabilitySlot.objects.create(
        school=school_a_other,
        instructor=None,
        weekday=0,
        starts_at=time(8, 0),
        ends_at=time(12, 0),
        is_available=True,
    )
    school_b = create_school("OSK Model B")

    register("clear:a", school_a1)
    register("clear:a", school_a2)
    register("clear:a", slot)
    register("clear:b", school_b)

    removed = clear_scenario_model("clear:a", DrivingSchool)

    assert removed == 2
    assert count_scenario("clear:a") == 1
    assert list(iter_scenario_objects("clear:a")) == [slot]
    assert count_scenario("clear:b") == 1
    # The underlying objects are untouched - only the stale registry rows go.
    assert DrivingSchool.objects.filter(pk=school_a1.pk).exists()
    assert DrivingSchool.objects.filter(pk=school_a2.pk).exists()
