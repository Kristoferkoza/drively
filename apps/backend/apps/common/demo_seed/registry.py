"""Scenario-scoped registry for synthetic seed data.

A row is keyed by `(content_type, object_id)`, so re-registering is an upsert, and only what is registered here is ever considered synthetic: cleanup never touches real data.
"""

from django.contrib.contenttypes.models import ContentType
from django.db.models import Q

from apps.common.models import DemoSeedRecord


def register(scenario_key: str, obj, run_id: str = "") -> None:
    """Upsert a registry row for `obj` under `scenario_key`.

    Registering the same object again updates the existing row, `(content_type, object_id)` being unique.
    """
    content_type = ContentType.objects.get_for_model(obj)
    DemoSeedRecord.objects.update_or_create(
        content_type=content_type,
        object_id=obj.pk,
        defaults={"scenario_key": scenario_key, "run_id": run_id},
    )


def scenario_key_for_demo_school(demo_school_slug: str) -> str:
    return f"demo:school:{demo_school_slug}"


def count_scenario(scenario_key: str) -> int:
    """Return the number of *live* registered objects for `scenario_key`.

    Rows whose target is already deleted are excluded, or a re-seed doubles the count with rows pointing at gone objects.
    """
    rows = DemoSeedRecord.objects.filter(scenario_key=scenario_key)
    ids_by_type: dict[int, list[int]] = {}
    for content_type_id, object_id in rows.values_list("content_type_id", "object_id"):
        ids_by_type.setdefault(content_type_id, []).append(object_id)
    live = 0
    for content_type_id, object_ids in ids_by_type.items():
        model = ContentType.objects.get_for_id(content_type_id).model_class()
        if model is None:
            continue
        live += model._default_manager.filter(pk__in=object_ids).count()
    return live


def live_scenario_ids(scenario_key: str, model) -> list[int]:
    """Return the PKs of *live* objects registered under `scenario_key`+`model`.

    Orphaned rows are excluded, and filtering by these ids is the only synthetic/real boundary there is, safe even on a school carrying genuine records.
    """
    content_type = ContentType.objects.get_for_model(model)
    object_ids = DemoSeedRecord.objects.filter(
        scenario_key=scenario_key,
        content_type=content_type,
    ).values_list("object_id", flat=True)
    return list(model.objects.filter(pk__in=object_ids).values_list("pk", flat=True))


def count_scenario_by_model(scenario_key: str, model) -> int:
    """Return the number of *live* registered rows for `scenario_key`+`model`.

    The live count per model for an operator-facing summary, orphaned rows excluded so repeated runs do not double it.
    """
    return len(live_scenario_ids(scenario_key, model))


def iter_scenario_objects(scenario_key: str):
    """Yield the model instances registered under `scenario_key`.

    A row whose object was already deleted by other means is skipped rather than raised on.
    """
    records = DemoSeedRecord.objects.filter(scenario_key=scenario_key)
    for record in records.select_related("content_type"):
        obj = record.content_object
        if obj is not None:
            yield obj


def clear_scenario_model(scenario_key: str, model) -> int:
    """Delete stale registry rows for `model` under `scenario_key`.

    Runs before a delete-then-recreate step so rows pointing at deleted objects do not accumulate; it touches neither the domain objects nor another scenario's rows.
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

    The live count is taken before any deletion, so a cascade between two registered objects still reports both, and the walk runs in reverse registration order, which is what `PROTECT` needs: children before the parents they reference.
    """
    live_objects = list(iter_scenario_objects(scenario_key))
    _purge_protected_lesson_documentation(live_objects)
    for obj in reversed(live_objects):
        obj.delete()
    DemoSeedRecord.objects.filter(scenario_key=scenario_key).delete()
    return len(live_objects)


def _purge_protected_lesson_documentation(live_objects) -> None:
    """Destroy the training documentation the scenario's lessons carry.

    The seed fabricates entries and audit logs without registering them, and they are `PROTECT`-guarded against the cascade this teardown relies on.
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
        ),
        enrollments=enrollment_ids,
    )
