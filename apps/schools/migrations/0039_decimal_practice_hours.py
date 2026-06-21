from decimal import Decimal

import django.core.validators
from django.db import migrations, models


class Migration(migrations.Migration):
    dependencies = [
        ("schools", "0038_driving_lesson_start_location"),
    ]

    operations = [
        migrations.AlterField(
            model_name="courseenrollment",
            name="practice_done",
            field=models.DecimalField(
                decimal_places=2,
                default=Decimal("0.00"),
                max_digits=5,
            ),
        ),
        migrations.AlterField(
            model_name="courseenrollment",
            name="practice_required",
            field=models.DecimalField(
                decimal_places=2,
                default=Decimal("30.00"),
                max_digits=5,
                validators=[
                    django.core.validators.MinValueValidator(Decimal("1.00")),
                    django.core.validators.MaxValueValidator(Decimal("100.00")),
                ],
            ),
        ),
        migrations.AlterField(
            model_name="drivinghourbalance",
            name="purchased_units",
            field=models.DecimalField(
                decimal_places=2,
                max_digits=6,
                validators=[
                    django.core.validators.MinValueValidator(Decimal("1.00")),
                    django.core.validators.MaxValueValidator(Decimal("100.00")),
                ],
            ),
        ),
        migrations.AlterField(
            model_name="drivinghourbalance",
            name="used_units",
            field=models.DecimalField(
                decimal_places=2,
                default=Decimal("0.00"),
                max_digits=6,
            ),
        ),
        migrations.AlterField(
            model_name="drivinglesson",
            name="practice_units",
            field=models.DecimalField(
                decimal_places=2,
                default=Decimal("1.00"),
                max_digits=5,
                validators=[
                    django.core.validators.MinValueValidator(Decimal("0.25")),
                    django.core.validators.MaxValueValidator(Decimal("10.00")),
                ],
            ),
        ),
    ]
