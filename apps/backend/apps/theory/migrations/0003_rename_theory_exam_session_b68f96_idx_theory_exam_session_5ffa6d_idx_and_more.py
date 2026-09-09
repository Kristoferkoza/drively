from django.db import migrations, models


class Migration(migrations.Migration):
    dependencies = [
        ("theory", "0002_theorypracticeanswer"),
    ]

    operations = [
        migrations.RenameIndex(
            model_name="examanswer",
            new_name="theory_exam_session_5ffa6d_idx",
            old_name="theory_exam_session_b68f96_idx",
        ),
        migrations.RenameIndex(
            model_name="examsession",
            new_name="theory_exam_user_id_b2c69f_idx",
            old_name="theory_exam_user_id_744141_idx",
        ),
        migrations.RenameIndex(
            model_name="examsession",
            new_name="theory_exam_started_157e1d_idx",
            old_name="theory_exam_started_9c68e4_idx",
        ),
        migrations.RenameIndex(
            model_name="question",
            new_name="theory_ques_scope_f5d8b4_idx",
            old_name="theory_ques_scope_b0f389_idx",
        ),
        migrations.RenameIndex(
            model_name="theorypracticeanswer",
            new_name="theory_theo_user_id_69a33c_idx",
            old_name="theory_theo_user_id_e4f62f_idx",
        ),
        migrations.RenameIndex(
            model_name="theorypracticeanswer",
            new_name="theory_theo_user_id_0f9cf4_idx",
            old_name="theory_theo_user_id_f7a7f6_idx",
        ),
        migrations.AddField(
            model_name="question",
            name="category",
            field=models.CharField(
                choices=[
                    ("road-rules", "Przepisy ruchu drogowego"),
                    ("driving-technique", "Technika kierowania pojazdem"),
                    ("vehicle-maintenance", "Budowa pojazdu i obsługa techniczna"),
                    ("accident-and-first-aid", "Wypadek i pierwsza pomoc"),
                ],
                default="road-rules",
                max_length=40,
            ),
        ),
        migrations.AddField(
            model_name="question",
            name="topic",
            field=models.CharField(blank=True, max_length=255),
        ),
        migrations.AddIndex(
            model_name="question",
            index=models.Index(
                fields=["category", "is_active"], name="theory_ques_categor_377466_idx"
            ),
        ),
    ]
