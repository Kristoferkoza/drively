from django.db import migrations, models


def _column_exists(schema_editor, table_name: str, column_name: str) -> bool:
    with schema_editor.connection.cursor() as cursor:
        columns = schema_editor.connection.introspection.get_table_description(
            cursor,
            table_name,
        )
    return any(getattr(column, "name", column[0]) == column_name for column in columns)


def add_cancellation_policy_hours_if_missing(apps, schema_editor):
    DrivingSchool = apps.get_model("schools", "DrivingSchool")
    table_name = DrivingSchool._meta.db_table
    column_name = "cancellation_policy_hours"
    if _column_exists(schema_editor, table_name, column_name):
        return

    field = models.PositiveSmallIntegerField(default=24)
    field.set_attributes_from_name(column_name)
    schema_editor.add_field(DrivingSchool, field)


def remove_cancellation_policy_hours_if_present(apps, schema_editor):
    DrivingSchool = apps.get_model("schools", "DrivingSchool")
    table_name = DrivingSchool._meta.db_table
    column_name = "cancellation_policy_hours"
    if not _column_exists(schema_editor, table_name, column_name):
        return

    field = models.PositiveSmallIntegerField(default=24)
    field.set_attributes_from_name(column_name)
    schema_editor.remove_field(DrivingSchool, field)


class Migration(migrations.Migration):
    dependencies = [
        ("schools", "0044_lesson_documentation"),
    ]

    operations = [
        migrations.SeparateDatabaseAndState(
            database_operations=[
                migrations.RunPython(
                    add_cancellation_policy_hours_if_missing,
                    remove_cancellation_policy_hours_if_present,
                ),
            ],
            state_operations=[
                migrations.AddField(
                    model_name="drivingschool",
                    name="cancellation_policy_hours",
                    field=models.PositiveSmallIntegerField(default=24),
                ),
            ],
        ),
    ]
