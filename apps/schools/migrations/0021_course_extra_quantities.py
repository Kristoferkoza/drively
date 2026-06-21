import django.core.validators
from django.db import migrations, models


class Migration(migrations.Migration):
    dependencies = [
        ("schools", "0020_course_enrollment_variant"),
    ]

    operations = [
        migrations.AddField(
            model_name="schoolcourseextra",
            name="unit_label",
            field=models.CharField(default="szt.", max_length=32),
        ),
        migrations.AddField(
            model_name="schoolcourseextra",
            name="min_quantity",
            field=models.PositiveSmallIntegerField(
                default=1,
                validators=[
                    django.core.validators.MinValueValidator(1),
                    django.core.validators.MaxValueValidator(100),
                ],
            ),
        ),
        migrations.AddField(
            model_name="schoolcourseextra",
            name="max_quantity",
            field=models.PositiveSmallIntegerField(
                default=1,
                validators=[
                    django.core.validators.MinValueValidator(1),
                    django.core.validators.MaxValueValidator(100),
                ],
            ),
        ),
        migrations.AddField(
            model_name="schoolcourseextra",
            name="quantity_step",
            field=models.PositiveSmallIntegerField(
                default=1,
                validators=[
                    django.core.validators.MinValueValidator(1),
                    django.core.validators.MaxValueValidator(100),
                ],
            ),
        ),
        migrations.AddField(
            model_name="schoolcourseextra",
            name="discount_rules",
            field=models.JSONField(blank=True, default=list),
        ),
        migrations.RemoveField(
            model_name="courseenrollment",
            name="selected_extra_uuids",
        ),
        migrations.AddField(
            model_name="courseenrollment",
            name="selected_extras",
            field=models.JSONField(blank=True, default=list),
        ),
    ]
