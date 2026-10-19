from django.db import migrations, models


class Migration(migrations.Migration):

    dependencies = [
        ("schools", "0140_candidate_profile_suspended_course"),
    ]

    operations = [
        migrations.AlterField(
            model_name="lessonofficialentry",
            name="instructor_signature_method",
            field=models.CharField(
                blank=True,
                choices=[
                    ("SESSION_CONFIRMATION", "Potwierdzenie po zalogowaniu"),
                    ("PAPER", "Podpis papierowy"),
                    ("QUALIFIED_SIGNATURE", "Podpis kwalifikowany"),
                    ("TRUSTED_PROFILE", "Profil zaufany"),
                ],
                max_length=32,
            ),
        ),
        migrations.AlterField(
            model_name="lessonofficialentry",
            name="student_signature_method",
            field=models.CharField(
                blank=True,
                choices=[
                    ("SESSION_CONFIRMATION", "Potwierdzenie po zalogowaniu"),
                    ("PAPER", "Podpis papierowy"),
                    ("QUALIFIED_SIGNATURE", "Podpis kwalifikowany"),
                    ("TRUSTED_PROFILE", "Profil zaufany"),
                ],
                max_length=32,
            ),
        ),
    ]
