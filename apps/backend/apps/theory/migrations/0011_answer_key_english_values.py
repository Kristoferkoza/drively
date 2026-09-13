# Take AnswerKey's stored values from "TAK"/"NIE" to "YES"/"NO", a serialized
# value being part of the data contract while the "Tak"/"Nie" labels stay copy.
# AlterField as well as RunPython, choices being frozen into migration state.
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
