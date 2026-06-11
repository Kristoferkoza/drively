from django.db import migrations


class Migration(migrations.Migration):
    dependencies = [
        ("licensing", "0001_initial"),
    ]

    operations = [
        migrations.RenameIndex(
            model_name="licensecategory",
            old_name="licensing_l_code_8ac243_idx",
            new_name="licensing_l_code_bb0584_idx",
        ),
        migrations.RenameIndex(
            model_name="licensecategory",
            old_name="licensing_l_is_acti_f495d3_idx",
            new_name="licensing_l_is_acti_727828_idx",
        ),
    ]
