"""Scenario-scoped registry for synthetic seed data.

Registering an object stores a row keyed by `(content_type, object_id)`, so
re-registering the same object is always an upsert rather than a duplicate.
Only rows explicitly registered here are ever considered synthetic; cleanup
functions never touch unregistered (real) data.
"""

from django.contrib.contenttypes.models import ContentType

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
    """
    live_objects = list(iter_scenario_objects(scenario_key))
    for obj in live_objects:
        obj.delete()
    DemoSeedRecord.objects.filter(scenario_key=scenario_key).delete()
    return len(live_objects)
