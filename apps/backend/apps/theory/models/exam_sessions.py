import uuid

from django.conf import settings
from django.core.validators import MaxValueValidator, MinValueValidator
from django.db import models
from django.db.models import Q
from django.utils import timezone

from apps.common.models import TimeStampedModel

from .catalog import AnswerKey, LicenseCategory, Question, QuestionScope


class ExamSessionStatus(models.TextChoices):
    IN_PROGRESS = "in-progress", "W trakcie"
    FINISHED = "finished", "Zakończona"
    EXPIRED = "expired", "Przedawniona"


class ExamSessionAccessMode(models.TextChoices):
    USER = "user", "Zalogowany użytkownik"
    GUEST_FREE = "guest-free", "Anonimowy egzamin próbny"


class ExamSession(TimeStampedModel):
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
    # Fixed at creation: a basic question has no reading phase, same total time.
    accelerated = models.BooleanField(default=False)
    # Fixed at creation: only an attempt started without theory access spends the day's free exam.
    free_attempt = models.BooleanField(default=True)

    # The phone's own identifier for a session solved offline, so a repeated
    # upload finds the attempt already recorded, and scoped to the user by the
    # constraint below so one device cannot name another's session.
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
            # The day's one free exam, held here because concurrent requests all see it unused;
            # a claimed guest session keeps GUEST_FREE and stays out of it.
            models.UniqueConstraint(
                fields=("user", "started_local_date"),
                condition=Q(access_mode=ExamSessionAccessMode.USER, free_attempt=True),
                name="unique_user_free_theory_exam_per_day",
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

    def __str__(self) -> str:
        return f"{self.session_id}: #{self.order + 1}"

    @property
    def total_seconds(self) -> int:
        return self.read_seconds + self.answer_seconds


class ExamAnswer(models.Model):
    session = models.ForeignKey(ExamSession, related_name="answers", on_delete=models.CASCADE)
    session_question = models.OneToOneField(
        ExamSessionQuestion,
        related_name="answer",
        on_delete=models.CASCADE,
    )
    # NULL is the timed-out question with no answer, which the API returns as null.
    selected_answer = models.CharField(  # noqa: DJ001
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
