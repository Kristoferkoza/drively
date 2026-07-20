from django.db import migrations

_BRANCH_SCOPED_MODELS = ("SchoolVehicle", "DrivingLesson", "CourseEnrollment")


def backfill_resource_branches(apps, schema_editor):
    """Assign every existing branch-scoped resource to its school's default
    branch (created by 0062). Additive: rows already carrying a branch are left
    untouched, and schools without a default branch are skipped rather than
    guessed.
    """
    Branch = apps.get_model("schools", "Branch")
    db_alias = schema_editor.connection.alias

    default_branch_by_school = {
        branch.school_id: branch.id
        for branch in Branch.objects.using(db_alias).filter(is_default=True)
    }
    if not default_branch_by_school:
        return

    for model_name in _BRANCH_SCOPED_MODELS:
        model = apps.get_model("schools", model_name)
        for school_id, branch_id in default_branch_by_school.items():
            model.objects.using(db_alias).filter(school_id=school_id, branch__isnull=True).update(
                branch_id=branch_id
            )


def clear_resource_branches(apps, schema_editor):
    db_alias = schema_editor.connection.alias
    for model_name in _BRANCH_SCOPED_MODELS:
        model = apps.get_model("schools", model_name)
        model.objects.using(db_alias).update(branch=None)


class Migration(migrations.Migration):

    dependencies = [
        ("schools", "0063_courseenrollment_branch_drivinglesson_branch_and_more"),
    ]

    operations = [
        migrations.RunPython(backfill_resource_branches, clear_resource_branches),
    ]
