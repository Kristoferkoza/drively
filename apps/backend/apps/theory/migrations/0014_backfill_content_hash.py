from django.db import migrations

from apps.theory.content_hash import build_question_content_hash


def fill_content_hash(apps, schema_editor):
    """Give questions imported before versioning existed a hash.

    Without it the first manifest reports an empty hash everywhere and a client treats the whole catalog as changed.
    """
    Question = apps.get_model("theory", "Question")
    QuestionOption = apps.get_model("theory", "QuestionOption")

    for question in Question.objects.filter(content_hash="").iterator():
        options = list(
            QuestionOption.objects.filter(question=question).values("key", "label", "order")
        )
        question.content_hash = build_question_content_hash(
            text=question.text,
            correct_answer=question.correct_answer,
            explanation=question.explanation,
            points=question.points,
            scope=question.scope,
            category=question.category,
            media_url=question.media_url,
            options=options,
        )
        question.save(update_fields=["content_hash"])


class Migration(migrations.Migration):
    dependencies = [
        ("theory", "0013_question_catalog_release"),
    ]

    operations = [
        migrations.RunPython(fill_content_hash, migrations.RunPython.noop),
    ]
