import uuid

from django.conf import settings
from django.core.validators import MaxValueValidator, MinValueValidator, RegexValidator
from django.db import models
from django.db.models import Q
from django.utils import timezone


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


class QuestionCatalogRelease(models.Model):
    """One published state of the ministry question catalog.

    The version is the ministry's own, taken from the catalog filename
    (KATALOG_..._072026.xlsx is 2026-07), because inventing a second numbering
    would mean nobody could tell which file a release came from.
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
    created_at = models.DateTimeField(auto_now_add=True)
    updated_at = models.DateTimeField(auto_now=True)

    objects = QuestionCatalogReleaseQuerySet.as_manager()

    class Meta:
        ordering = ("-published_at", "-version")
        verbose_name = "Question catalog release"
        verbose_name_plural = "Question catalog releases"

    def __str__(self) -> str:
        return f"{self.version} ({self.status})"


class LicenseCategory(models.Model):
    code = models.CharField(max_length=10, primary_key=True)
    name = models.CharField(max_length=80)
    order = models.PositiveSmallIntegerField(default=0)
    is_active = models.BooleanField(default=True)
    created_at = models.DateTimeField(auto_now_add=True)
    updated_at = models.DateTimeField(auto_now=True)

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


class ExamSessionStatus(models.TextChoices):
    IN_PROGRESS = "in-progress", "W trakcie"
    FINISHED = "finished", "Zakończona"
    EXPIRED = "expired", "Przedawniona"


class ExamSessionAccessMode(models.TextChoices):
    USER = "user", "Zalogowany użytkownik"
    GUEST_FREE = "guest-free", "Anonimowy egzamin próbny"


class Question(models.Model):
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
    # The mobile variant, built by build_theory_mobile_media. Originals run to
    # 3.3 GB for category B alone, which is not something anyone downloads to a
    # phone, so the offline manifest points here instead. Empty means the
    # variant has not been built yet, not that the question carries no media.
    mobile_media_url = models.URLField(blank=True)
    mobile_media_bytes = models.PositiveIntegerField(default=0)

    created_at = models.DateTimeField(auto_now_add=True)
    updated_at = models.DateTimeField(auto_now=True)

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


class ExamSession(models.Model):
    id = models.UUIDField(primary_key=True, default=uuid.uuid4, editable=False)
    user = models.ForeignKey(
        settings.AUTH_USER_MODEL,
        related_name="theory_exam_sessions",
        on_delete=models.CASCADE,
        null=True,
        blank=True,
    )
    access_mode = models.CharField(
        max_length=20,
        choices=ExamSessionAccessMode.choices,
        default=ExamSessionAccessMode.USER,
    )
    guest_key_hash = models.CharField(max_length=64, blank=True, db_index=True)
    started_local_date = models.DateField(null=True, blank=True, db_index=True)
    license_category = models.ForeignKey(
        LicenseCategory,
        related_name="exam_sessions",
        on_delete=models.PROTECT,
        default="B",
    )
    language = models.CharField(max_length=5, default="pl")
    status = models.CharField(
        max_length=20,
        choices=ExamSessionStatus.choices,
        default=ExamSessionStatus.IN_PROGRESS,
    )
    started_at = models.DateTimeField(default=timezone.now)
    current_index = models.PositiveSmallIntegerField(default=0)
    current_question_started_at = models.DateTimeField(default=timezone.now)
    total_questions = models.PositiveSmallIntegerField(default=32)
    total_seconds = models.PositiveIntegerField(default=25 * 60)
    pass_score = models.PositiveSmallIntegerField(default=68)
    max_score = models.PositiveSmallIntegerField(default=74)
    finished_at = models.DateTimeField(null=True, blank=True)

    created_at = models.DateTimeField(auto_now_add=True)
    updated_at = models.DateTimeField(auto_now=True)

    # Set only by a session solved on a device with no network and uploaded
    # afterwards. It is the phone's own identifier, so a repeated upload finds
    # the attempt already recorded instead of writing a second one. Scoped to the
    # user by the constraint below, so one device cannot name another's session.
    client_session_id = models.CharField(max_length=64, blank=True, default="")

    class Meta:
        ordering = ("-created_at",)
        indexes = [
            models.Index(fields=("user", "status")),
            models.Index(
                fields=("access_mode", "guest_key_hash", "started_local_date"),
                name="theory_exam_access__d4e3a2_idx",
            ),
            models.Index(fields=("license_category", "status")),
            models.Index(fields=("started_at",)),
        ]
        constraints = [
            models.UniqueConstraint(
                fields=("guest_key_hash", "started_local_date"),
                condition=Q(access_mode=ExamSessionAccessMode.GUEST_FREE),
                name="unique_guest_theory_exam_per_day",
            ),
            models.UniqueConstraint(
                fields=("user", "client_session_id"),
                condition=~Q(client_session_id=""),
                name="unique_offline_theory_exam_per_user",
            ),
        ]

    def __str__(self) -> str:
        owner = self.user or self.access_mode
        return f"Theory exam {self.id} - {owner} - {self.status}"


class ExamSessionQuestion(models.Model):
    id = models.UUIDField(primary_key=True, default=uuid.uuid4, editable=False)
    session = models.ForeignKey(
        ExamSession, related_name="session_questions", on_delete=models.CASCADE
    )
    question = models.ForeignKey(
        Question, related_name="session_questions", on_delete=models.PROTECT
    )
    order = models.PositiveSmallIntegerField()

    read_seconds = models.PositiveSmallIntegerField(default=0)
    answer_seconds = models.PositiveSmallIntegerField(default=50)

    snapshot_external_id = models.CharField(max_length=160)
    snapshot_scope = models.CharField(max_length=20, choices=QuestionScope.choices)
    snapshot_points = models.PositiveSmallIntegerField(
        validators=[MinValueValidator(1), MaxValueValidator(3)]
    )
    snapshot_text = models.TextField()
    snapshot_options = models.JSONField(default=list)
    snapshot_correct_answer = models.CharField(max_length=3, choices=AnswerKey.choices)
    snapshot_explanation = models.TextField(blank=True)
    snapshot_media = models.JSONField(null=True, blank=True)

    created_at = models.DateTimeField(auto_now_add=True)

    class Meta:
        ordering = ("order",)
        constraints = [
            models.UniqueConstraint(
                fields=("session", "order"), name="unique_session_question_order"
            ),
            models.UniqueConstraint(
                fields=("session", "question"), name="unique_session_question_source"
            ),
        ]

    @property
    def total_seconds(self) -> int:
        return self.read_seconds + self.answer_seconds

    def __str__(self) -> str:
        return f"{self.session_id}: #{self.order + 1}"


class ExamAnswer(models.Model):
    session = models.ForeignKey(ExamSession, related_name="answers", on_delete=models.CASCADE)
    session_question = models.OneToOneField(
        ExamSessionQuestion,
        related_name="answer",
        on_delete=models.CASCADE,
    )
    selected_answer = models.CharField(
        max_length=3, choices=AnswerKey.choices, null=True, blank=True
    )
    is_correct = models.BooleanField(default=False)
    awarded_points = models.PositiveSmallIntegerField(default=0)
    timed_out = models.BooleanField(default=False)
    answered_at = models.DateTimeField(default=timezone.now)

    class Meta:
        ordering = ("session_question__order",)
        indexes = [models.Index(fields=("session",))]

    def __str__(self) -> str:
        return f"{self.session_id}: {self.session_question_id}"


class TheoryPracticeAnswer(models.Model):
    user = models.ForeignKey(
        settings.AUTH_USER_MODEL,
        related_name="theory_practice_answers",
        on_delete=models.CASCADE,
    )
    question = models.ForeignKey(
        Question,
        related_name="practice_answers",
        on_delete=models.PROTECT,
    )
    selected_answer = models.CharField(max_length=3, choices=AnswerKey.choices)
    is_correct = models.BooleanField(default=False)
    answered_at = models.DateTimeField(default=timezone.now)
    # Same role as ExamSession.client_session_id: an answer given with no network
    # is replayed later, and without a key from the device the replay would count
    # twice in the accuracy the summary reports.
    client_answer_id = models.CharField(max_length=64, blank=True, default="")

    class Meta:
        ordering = ("-answered_at", "-id")
        indexes = [
            models.Index(fields=("user", "question", "-answered_at")),
            models.Index(fields=("user", "is_correct")),
        ]
        constraints = [
            models.UniqueConstraint(
                fields=("user", "client_answer_id"),
                condition=~Q(client_answer_id=""),
                name="unique_offline_practice_answer_per_user",
            ),
        ]

    def __str__(self) -> str:
        return f"{self.user_id}: {self.question.external_id} - {self.selected_answer}"
