from django.db import migrations

DEFAULT_BRANCH_NAME = "Oddział główny"


def create_default_branches(apps, schema_editor):
    """Give every existing school a default branch that inherits its address.

    Kept in sync with ``apps.schools.services.branches.ensure_default_branch``;
    migrations stay self-contained and cannot import app services, so the
    field-copy is duplicated here on purpose.
    """
    DrivingSchool = apps.get_model("schools", "DrivingSchool")
    Branch = apps.get_model("schools", "Branch")
    db_alias = schema_editor.connection.alias

    for school in DrivingSchool.objects.using(db_alias).all():
        # Same "needs a default" predicate as ensure_default_branch.
        if Branch.objects.using(db_alias).filter(school=school, is_default=True).exists():
            continue
        Branch.objects.using(db_alias).create(
            school=school,
            name=DEFAULT_BRANCH_NAME,
            street=school.street,
            postal_code=school.postal_code,
            city=school.city,
            latitude=school.latitude,
            longitude=school.longitude,
            is_default=True,
        )


def delete_default_branches(apps, schema_editor):
    Branch = apps.get_model("schools", "Branch")
    db_alias = schema_editor.connection.alias
    # Safe while no resource references a branch yet (slice 1 adds no FK to it).
    Branch.objects.using(db_alias).filter(is_default=True).delete()


class Migration(migrations.Migration):

    dependencies = [
        ("schools", "0061_schoolstaffmembership_all_branches_branch_and_more"),
    ]

    operations = [
        migrations.RunPython(create_default_branches, delete_default_branches),
    ]
