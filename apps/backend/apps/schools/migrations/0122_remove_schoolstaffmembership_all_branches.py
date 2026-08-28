from django.db import migrations


class Migration(migrations.Migration):
    """Drop ``all_branches``, the second field that claimed to describe reach.

    ``data_scope`` already answers whose rows a membership reaches, and every
    scope engine reads it. This boolean stayed behind saying the same thing in
    its own words, and nothing kept the two in step: the endpoint that writes
    the scope never touched it, so three readers (the home branch for created
    resources, the branch list in the staff payload, and a branch team count)
    kept answering from a column that defaulted to True and was never updated.
    A member moved to "selected branches" was reported as posted nowhere.

    Reversible in schema only: the column returns with its old default, but the
    reach it used to describe now lives in ``data_scope`` and the branch list.
    """

    dependencies = [
        ("schools", "0121_remove_schoolstaffmembership_position"),
    ]

    operations = [
        migrations.RemoveField(
            model_name="schoolstaffmembership",
            name="all_branches",
        ),
    ]
