"""Scenario-scoped registry for synthetic seed data.

Registering an object stores a row keyed by `(content_type, object_id)`, so
re-registering the same object is always an upsert rather than a duplicate.
Only rows explicitly registered here are ever considered synthetic; cleanup
functions never touch unregistered (real) data.
"""

from django.contrib.contenttypes.models import ContentType
from django.db.models import Q

from apps.common.models import DemoSeedRecord


def register(scenario_key: str, obj, run_id: str = "") -> None:
    """Upsert a registry row for `obj` under `scenario_key`.

    Registering the same object again - under the same or a different
    scenario key - updates the existing row instead of creating a duplicate,
    because `(content_type, object_id)` is unique.
    """
    content_type = ContentType.objects.get_for_model(obj)
    DemoSeedRecord.objects.update_or_create(
        content_type=content_type,
        object_id=obj.pk,
        defaults={"scenario_key": scenario_key, "run_id": run_id},
    )


def count_scenario(scenario_key: str) -> int:
    """Return the number of registered rows for `scenario_key`."""
    return DemoSeedRecord.objects.filter(scenario_key=scenario_key).count()


def count_scenario_by_model(scenario_key: str, model) -> int:
    """Return the number of registered rows for `scenario_key` and `model`.

    Used to break a scenario's total registry count down per model (e.g. for
    an operator-facing summary), without touching or iterating the underlying
    domain objects.
    """
    content_type = ContentType.objects.get_for_model(model)
    return DemoSeedRecord.objects.filter(
        scenario_key=scenario_key,
        content_type=content_type,
    ).count()


def iter_scenario_objects(scenario_key: str):
    """Yield the model instances registered under `scenario_key`.

    A registry row whose referenced object was already deleted by other
    means is skipped silently rather than raising.
    """
    records = DemoSeedRecord.objects.filter(scenario_key=scenario_key)
    for record in records.select_related("content_type"):
        obj = record.content_object
        if obj is not None:
            yield obj


def clear_scenario_model(scenario_key: str, model) -> int:
    """Delete stale registry rows for `model` under `scenario_key`.

    Used before a delete-then-recreate seed step (rather than
    update_or_create) so registry rows pointing at already-deleted objects
    don't accumulate across repeated seed runs. Returns the number of rows
    removed. Does not touch the underlying domain objects (they are
    expected to already be gone by the time this runs) or rows registered
    under any other scenario key.
    """
    content_type = ContentType.objects.get_for_model(model)
    queryset = DemoSeedRecord.objects.filter(
        scenario_key=scenario_key,
        content_type=content_type,
    )
    count = queryset.count()
    queryset.delete()
    return count


def delete_scenario(scenario_key: str) -> int:
    """Delete the objects registered under `scenario_key` and their rows.

    Returns the number of underlying objects that were live (registered and
    not already gone) when this call started. That count is captured before
    any deletion happens, so it stays accurate even when deleting one
    registered object cascades onto another registered object earlier in the
    same scenario (e.g. an enrollment and its instructor assignment proposal):
    both were live and both end up deleted, whether directly or transitively.
    Registry rows whose target object is already gone are cleared without
    error. Rows registered under any other scenario key are never touched.

    Objects are deleted in reverse registration order. Registration follows
    creation, so parents are registered before the children that reference them
    and the reverse walk removes children first — which is what `PROTECT` on a
    staff membership requires before its user can go.
    """
    live_objects = list(iter_scenario_objects(scenario_key))
    _purge_protected_lesson_documentation(live_objects)
    for obj in reversed(live_objects):
        obj.delete()
    DemoSeedRecord.objects.filter(scenario_key=scenario_key).delete()
    return len(live_objects)


def _purge_protected_lesson_documentation(live_objects) -> None:
    """Destroy the training documentation the scenario's lessons carry.

    The seed fabricates official entries and audit logs without registering
    them, so reverse order alone cannot reach them. They are `PROTECT`-guarded
    against exactly the cascade this teardown relies on, so the scenario has to
    say explicitly that its synthetic journal goes too.
    """
    from apps.schools.models import CourseEnrollment, DrivingLesson
    from apps.schools.services.lesson_documentation import purge_lesson_documentation

    lesson_ids = [obj.pk for obj in live_objects if isinstance(obj, DrivingLesson)]
    enrollment_ids = [obj.pk for obj in live_objects if isinstance(obj, CourseEnrollment)]
    if not lesson_ids and not enrollment_ids:
        return

    purge_lesson_documentation(
        lessons=DrivingLesson.objects.filter(
            Q(pk__in=lesson_ids) | Q(enrollment_id__in=enrollment_ids)
        )
    )
