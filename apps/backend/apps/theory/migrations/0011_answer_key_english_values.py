# Take AnswerKey's stored values from "TAK"/"NIE" to "YES"/"NO". The member
# names were already English; only the values were Polish, and a serialized
# value is part of the data contract (docs/development/language-convention.md,
# "Enum and domain values"). The "Tak"/"Nie" labels stay Polish - they are copy.
#
# "TAK" was never an external contract: importers/parsing.py maps the question
# bank's own "T"/"N" onto AnswerKey, so the Polish spelling was Drively's choice.
#
# Two parts, and both are needed:
#   - AlterField on all five fields, because choices go through deconstruct()
#     and are frozen into migration state (0001_initial and 0002 still carry the
#     ("TAK", "Tak") tuple). Without it, test_migrations_consistency reports
#     model drift and the tree goes red without saying why.
#   - RunPython for the rows already written.
#
# max_length=3 already fits "YES"/"NO", so there is no DDL change and no risk of
# truncating data. The rewrite is reversible; backward() restores the Polish
# values so a revert of this migration leaves a consistent database.
from django.db import migrations, models

ANSWER_KEY_VALUES = (("TAK", "YES"), ("NIE", "NO"))

# model name -> field storing an AnswerKey value
ANSWER_KEY_FIELDS = (
    ("Question", "correct_answer"),
    ("QuestionOption", "key"),
    ("ExamSessionQuestion", "snapshot_correct_answer"),
    ("ExamAnswer", "selected_answer"),
    ("TheoryPracticeAnswer", "selected_answer"),
)

ANSWER_KEY_CHOICES = [
    ("YES", "Tak"),
    ("NO", "Nie"),
    ("A", "A"),
    ("B", "B"),
    ("C", "C"),
]


def _rewrite(apps, pairs):
    for model_name, field in ANSWER_KEY_FIELDS:
        model = apps.get_model("theory", model_name)
        for old, new in pairs:
            model.objects.filter(**{field: old}).update(**{field: new})


def forward(apps, schema_editor):
    _rewrite(apps, ANSWER_KEY_VALUES)


def backward(apps, schema_editor):
    _rewrite(apps, tuple((new, old) for old, new in ANSWER_KEY_VALUES))


class Migration(migrations.Migration):
    dependencies = [
        ("theory", "0010_guest_exam_sessions"),
    ]

    operations = [
        migrations.AlterField(
            model_name="examanswer",
            name="selected_answer",
            field=models.CharField(
                blank=True,
                choices=ANSWER_KEY_CHOICES,
                max_length=3,
                null=True,
            ),
        ),
        migrations.AlterField(
            model_name="examsessionquestion",
            name="snapshot_correct_answer",
            field=models.CharField(choices=ANSWER_KEY_CHOICES, max_length=3),
        ),
        migrations.AlterField(
            model_name="question",
            name="correct_answer",
            field=models.CharField(choices=ANSWER_KEY_CHOICES, max_length=3),
        ),
        migrations.AlterField(
            model_name="questionoption",
            name="key",
            field=models.CharField(choices=ANSWER_KEY_CHOICES, max_length=3),
        ),
        migrations.AlterField(
            model_name="theorypracticeanswer",
            name="selected_answer",
            field=models.CharField(choices=ANSWER_KEY_CHOICES, max_length=3),
        ),
        migrations.RunPython(forward, backward),
    ]
