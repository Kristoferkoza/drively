from django.db import migrations


class Migration(migrations.Migration):
    dependencies = [
        ("theory", "0006_expand_theory_question_categories"),
    ]

    operations = [
        migrations.RenameIndex(
            model_name="examsession",
            old_name="theory_exam_license__f4f21e_idx",
            new_name="theory_exam_license_94b2f8_idx",
        ),
        migrations.RenameIndex(
            model_name="questionlicensecategory",
            old_name="theory_ques_license__9c34a9_idx",
            new_name="theory_ques_license_7e9126_idx",
        ),
    ]
