from django.db import migrations, models


class Migration(migrations.Migration):

    dependencies = [
        ("driver_zone", "0014_driver_zone_submission_moderation"),
    ]

    operations = [
        migrations.AddField(
            model_name="driverzonepost",
            name="material_type",
            field=models.CharField(
                blank=True,
                choices=[
                    ("VIDEO", "Wideo"),
                    ("PDF", "PDF"),
                    ("ARTICLE", "Artykuł"),
                    ("ONLINE_COURSE", "Kurs online"),
                    ("CHECKLIST", "Checklista"),
                    ("EBOOK", "E-book"),
                    ("EXAM_ROUTE", "Trasa egzaminacyjna"),
                    ("EXERCISES", "Ćwiczenia"),
                ],
                max_length=32,
            ),
        ),
        migrations.AddField(
            model_name="driverzonepost",
            name="learning_category",
            field=models.CharField(
                blank=True,
                choices=[
                    ("THEORY", "Teoria"),
                    ("MANEUVERING_AREA", "Plac manewrowy"),
                    ("PARKING", "Parkowanie"),
                    ("INTERSECTIONS", "Skrzyżowania"),
                    ("ROUNDABOUTS", "Ronda"),
                    ("CITY_DRIVING", "Jazda po mieście"),
                    ("FIRST_AID", "Pierwsza pomoc"),
                    ("ROAD_SIGNS", "Znaki drogowe"),
                    ("EXAM_STRESS", "Stres przed egzaminem"),
                    ("PRACTICAL_EXAM", "Egzamin praktyczny"),
                    ("THEORY_EXAM", "Egzamin teoretyczny"),
                ],
                max_length=40,
            ),
        ),
        migrations.AddField(
            model_name="driverzonepost",
            name="course_stage",
            field=models.CharField(
                blank=True,
                choices=[
                    ("BEFORE_COURSE", "Przed kursem"),
                    ("THEORY_IN_PROGRESS", "W trakcie teorii"),
                    ("FIRST_DRIVES", "Pierwsze jazdy"),
                    ("BEFORE_INTERNAL_EXAM", "Przed egzaminem wewnętrznym"),
                    ("BEFORE_STATE_EXAM", "Przed egzaminem państwowym"),
                    ("AFTER_FAILED_EXAM", "Po niezdanym egzaminie"),
                    ("AFTER_PASSED_EXAM", "Po zdanym egzaminie"),
                ],
                max_length=40,
            ),
        ),
        migrations.AddField(
            model_name="driverzonepost",
            name="price_type",
            field=models.CharField(
                blank=True,
                choices=[
                    ("FREE", "Darmowy"),
                    ("PAID", "Płatny"),
                    ("FREEMIUM", "Freemium"),
                ],
                max_length=20,
            ),
        ),
        migrations.AddField(
            model_name="driverzonepost",
            name="price_amount",
            field=models.DecimalField(
                blank=True,
                decimal_places=2,
                max_digits=8,
                null=True,
            ),
        ),
        migrations.AddField(
            model_name="driverzonepost",
            name="price_currency",
            field=models.CharField(blank=True, max_length=3),
        ),
        migrations.AddField(
            model_name="driverzonepost",
            name="purchase_url",
            field=models.URLField(blank=True),
        ),
        migrations.AddField(
            model_name="driverzonepost",
            name="is_drively_intermediated",
            field=models.BooleanField(default=False),
        ),
        migrations.AddField(
            model_name="driverzonepost",
            name="commercial_label",
            field=models.CharField(
                blank=True,
                choices=[
                    ("PARTNER_MATERIAL", "Materiał partnera"),
                    ("EXTERNAL_OFFER", "Oferta zewnętrzna"),
                    ("PROMOTED", "Promowane"),
                ],
                max_length=32,
            ),
        ),
        migrations.AddField(
            model_name="driverzonepost",
            name="author_role",
            field=models.CharField(blank=True, max_length=120),
        ),
        migrations.AddField(
            model_name="driverzonepost",
            name="author_city",
            field=models.CharField(blank=True, max_length=120),
        ),
        migrations.AddField(
            model_name="driverzonepost",
            name="author_school_name",
            field=models.CharField(blank=True, max_length=150),
        ),
        migrations.AddField(
            model_name="driverzonepost",
            name="author_url",
            field=models.URLField(blank=True),
        ),
        migrations.AddField(
            model_name="driverzonepost",
            name="author_bio",
            field=models.CharField(blank=True, max_length=500),
        ),
        migrations.AddField(
            model_name="driverzonepost",
            name="author_verification_status",
            field=models.CharField(
                blank=True,
                choices=[
                    ("VERIFIED_INSTRUCTOR", "Zweryfikowany instruktor"),
                    ("VERIFIED_SCHOOL", "Zweryfikowana szkoła"),
                    ("DRIVELY_PARTNER", "Partner Drively"),
                ],
                max_length=40,
            ),
        ),
        migrations.AddIndex(
            model_name="driverzonepost",
            index=models.Index(
                fields=["status", "kind", "material_type"],
                name="dz_post_material_type_idx",
            ),
        ),
        migrations.AddIndex(
            model_name="driverzonepost",
            index=models.Index(
                fields=["status", "kind", "learning_category"],
                name="dz_post_learning_cat_idx",
            ),
        ),
        migrations.AddIndex(
            model_name="driverzonepost",
            index=models.Index(
                fields=["status", "kind", "course_stage"],
                name="dz_post_course_stage_idx",
            ),
        ),
        migrations.AddIndex(
            model_name="driverzonepost",
            index=models.Index(
                fields=["status", "kind", "price_type"],
                name="dz_post_price_type_idx",
            ),
        ),
        migrations.AddIndex(
            model_name="driverzonepost",
            index=models.Index(
                fields=["status", "kind", "commercial_label"],
                name="dz_post_commercial_idx",
            ),
        ),
    ]
