import pytest

from apps.common.demo_seed.registry import (
    count_scenario,
    delete_scenario,
    iter_scenario_objects,
    register,
)
from apps.common.models import DemoSeedRecord
from apps.schools.models import DrivingSchool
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
