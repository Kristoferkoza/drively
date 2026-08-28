from django.db import migrations


class Migration(migrations.Migration):
    """Drop ``position``, which never held anything a person typed.

    It looked like a descriptive job title but took exactly two values, both
    hardcoded: "Właściciel szkoły" when a school was created and "Instruktor"
    when a roster was imported. The school-code join flow, which is how most
    staff arrive, left it empty, and nothing refreshed it when permissions
    changed. That made it a role label frozen at membership creation, the same
    defect this change removes from the derived roleLabel.

    Reversible in schema only: the column comes back empty, because the values
    it used to carry were constants rather than data, and the two writers that
    produced them are gone.
    """

    dependencies = [
        ("schools", "0120_merge_indistinguishable_permission_keys"),
    ]

    operations = [
        migrations.RemoveField(
            model_name="schoolstaffmembership",
            name="position",
        ),
    ]
