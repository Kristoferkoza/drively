from django.core.validators import MaxValueValidator, MinValueValidator, RegexValidator
from django.db import models

from apps.common.models import TimeStampedModel


class QuestionScope(models.TextChoices):
    BASIC = "basic", "Podstawowe"
    SPECIALIST = "specialist", "Specjalistyczne"


class AnswerKey(models.TextChoices):
    YES = "YES", "Tak"
    NO = "NO", "Nie"
    A = "A", "A"
    B = "B", "B"
    C = "C", "C"


class MediaType(models.TextChoices):
    IMAGE = "image", "Obraz"
    VIDEO = "video", "Wideo"


class CatalogReleaseStatus(models.TextChoices):
    DRAFT = "draft", "Szkic"
    PUBLISHED = "published", "Opublikowane"
    SUPERSEDED = "superseded", "Zastąpione"


class QuestionCatalogReleaseQuerySet(models.QuerySet):
    def current(self):
        return self.filter(status=CatalogReleaseStatus.PUBLISHED).order_by("-published_at").first()


class QuestionCatalogRelease(TimeStampedModel):
    """One published state of the ministry question catalog.

    The version is the ministry's own, read off the catalog filename, so a release can always be traced to the file it came from.
    """

    version = models.CharField(
        max_length=20,
        unique=True,
        validators=[
            RegexValidator(
                r"^\d{4}-\d{2}$",
                message="Wersja katalogu ma format RRRR-MM, na przykład 2026-07.",
            )
        ],
    )
    source_file_name = models.CharField(max_length=255, blank=True)
    status = models.CharField(
        max_length=20,
        choices=CatalogReleaseStatus.choices,
        default=CatalogReleaseStatus.DRAFT,
    )
    question_count = models.PositiveIntegerField(default=0)
    # Measured at publish time, not guessed at read time: the download screen
    # promises a number of megabytes and a wrong promise is worse than none.
    text_bundle_bytes = models.JSONField(default=dict, blank=True)
    notes = models.TextField(blank=True)
    published_at = models.DateTimeField(null=True, blank=True)

    objects = QuestionCatalogReleaseQuerySet.as_manager()

    class Meta:
        ordering = ("-published_at", "-version")
        verbose_name = "Question catalog release"
        verbose_name_plural = "Question catalog releases"

    def __str__(self) -> str:
        return f"{self.version} ({self.status})"


class LicenseCategory(TimeStampedModel):
    code = models.CharField(max_length=10, primary_key=True)
    name = models.CharField(max_length=80)
    order = models.PositiveSmallIntegerField(default=0)
    is_active = models.BooleanField(default=True)

    class Meta:
        ordering = ("order", "code")
        verbose_name = "Driving license category"
        verbose_name_plural = "Driving license categories"

    def __str__(self) -> str:
        return self.name


class QuestionCategory(models.TextChoices):
    ROAD_SIGNS_AND_SIGNALS = "road-signs-and-signals", "Znaki i sygnały drogowe"
    RIGHT_OF_WAY = "right-of-way", "Pierwszeństwo przejazdu"
    SPEED_AND_DISTANCE = "speed-and-distance", "Prędkość i odstęp"
    TRAFFIC_MANOEUVRES = "traffic-manoeuvres", "Manewry w ruchu drogowym"
    DRIVER_OBLIGATIONS = "driver-obligations", "Obowiązki kierowcy"
    ROAD_RULES = "road-rules", "Pozostałe przepisy ruchu drogowego"
    DRIVING_TECHNIQUE = "driving-technique", "Technika kierowania pojazdem"
    VEHICLE_MAINTENANCE = "vehicle-maintenance", "Budowa pojazdu i obsługa techniczna"
    ACCIDENT_AND_FIRST_AID = "accident-and-first-aid", "Wypadek i pierwsza pomoc"


class Question(TimeStampedModel):
    external_id = models.SlugField(max_length=160, unique=True)
    scope = models.CharField(max_length=20, choices=QuestionScope.choices)
    points = models.PositiveSmallIntegerField(
        validators=[MinValueValidator(1), MaxValueValidator(3)]
    )
    category = models.CharField(
        max_length=40,
        choices=QuestionCategory.choices,
        default=QuestionCategory.ROAD_RULES,
    )
    topic = models.CharField(max_length=255, blank=True)
    text = models.TextField()
    correct_answer = models.CharField(max_length=3, choices=AnswerKey.choices)
    explanation = models.TextField(blank=True)
    is_active = models.BooleanField(default=True)
    content_hash = models.CharField(max_length=32, blank=True, db_index=True)
    license_categories = models.ManyToManyField(
        LicenseCategory,
        through="QuestionLicenseCategory",
        related_name="questions",
        blank=True,
    )

    media_type = models.CharField(max_length=20, choices=MediaType.choices, blank=True)
    media_url = models.URLField(blank=True)
    media_mime_type = models.CharField(max_length=120, blank=True)
    media_title = models.CharField(max_length=255, blank=True)
    media_alt = models.CharField(max_length=255, blank=True)
    media_bytes = models.PositiveIntegerField(default=0)
    # The mobile variant the offline manifest points at, the originals running
    # to 3.3 GB for category B alone. Empty means it has not been built yet,
    # never that the question carries no media.
    mobile_media_url = models.URLField(blank=True)
    mobile_media_bytes = models.PositiveIntegerField(default=0)

    class Meta:
        ordering = ("scope", "-points", "external_id")
        indexes = [
            models.Index(fields=("scope", "points", "is_active")),
            models.Index(fields=("category", "is_active")),
        ]

    def __str__(self) -> str:
        return f"{self.external_id} ({self.scope}, {self.points} pkt)"


class QuestionLicenseCategory(models.Model):
    question = models.ForeignKey(
        Question, related_name="license_category_links", on_delete=models.CASCADE
    )
    license_category = models.ForeignKey(
        LicenseCategory,
        related_name="question_links",
        on_delete=models.PROTECT,
    )
    created_at = models.DateTimeField(auto_now_add=True)

    class Meta:
        constraints = [
            models.UniqueConstraint(
                fields=("question", "license_category"),
                name="unique_question_license_category",
            ),
        ]
        indexes = [
            models.Index(fields=("license_category", "question")),
        ]

    def __str__(self) -> str:
        return f"{self.question.external_id}: {self.license_category_id}"


class QuestionOption(models.Model):
    question = models.ForeignKey(Question, related_name="options", on_delete=models.CASCADE)
    key = models.CharField(max_length=3, choices=AnswerKey.choices)
    label = models.CharField(max_length=500)
    order = models.PositiveSmallIntegerField(default=0)

    class Meta:
        ordering = ("order", "key")
        constraints = [
            models.UniqueConstraint(fields=("question", "key"), name="unique_question_option_key"),
        ]

    def __str__(self) -> str:
        return f"{self.question.external_id}: {self.key}"


class TranslationLanguage(models.TextChoices):
    UK = "uk", "Ukrainski"
    DE = "de", "Niemiecki"
    EN = "en", "Angielski"


class QuestionTranslation(models.Model):
    question = models.ForeignKey(Question, related_name="translations", on_delete=models.CASCADE)
    language = models.CharField(max_length=5, choices=TranslationLanguage.choices)
    text = models.TextField()

    class Meta:
        constraints = [
            models.UniqueConstraint(
                fields=("question", "language"), name="unique_question_translation_language"
            ),
        ]
        indexes = [models.Index(fields=("question", "language"))]

    def __str__(self) -> str:
        return f"{self.question.external_id} [{self.language}]"


class QuestionOptionTranslation(models.Model):
    option = models.ForeignKey(
        QuestionOption, related_name="translations", on_delete=models.CASCADE
    )
    language = models.CharField(max_length=5, choices=TranslationLanguage.choices)
    label = models.CharField(max_length=500)

    class Meta:
        constraints = [
            models.UniqueConstraint(
                fields=("option", "language"), name="unique_question_option_translation_language"
            ),
        ]
        indexes = [models.Index(fields=("option", "language"))]

    def __str__(self) -> str:
        return f"{self.option_id} [{self.language}]"
