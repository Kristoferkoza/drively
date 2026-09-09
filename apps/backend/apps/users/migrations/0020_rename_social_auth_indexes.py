from django.db import migrations


class Migration(migrations.Migration):

    dependencies = [
        ("users", "0019_social_oauth"),
    ]

    operations = [
        migrations.RenameIndex(
            model_name="socialaccount",
            new_name="users_socia_provide_f3abb4_idx",
            old_name="users_socia_provide_62d52f_idx",
        ),
        migrations.RenameIndex(
            model_name="socialaccount",
            new_name="users_socia_email_7da345_idx",
            old_name="users_socia_email_260e2c_idx",
        ),
        migrations.RenameIndex(
            model_name="socialauthtoken",
            new_name="users_socia_token_h_f1715d_idx",
            old_name="users_socia_token_h_daa404_idx",
        ),
        migrations.RenameIndex(
            model_name="socialauthtoken",
            new_name="users_socia_expires_25a51b_idx",
            old_name="users_socia_expires_27ef47_idx",
        ),
    ]
