from django.conf import settings
from django.core.validators import MaxValueValidator, MinValueValidator
from django.db import models
from django.utils import timezone

from apps.common.models import UuidModel

from .choices import SchoolReviewStatus


class SchoolReview(UuidModel):
    school = models.ForeignKey(
        "schools.DrivingSchool",
        related_name="reviews",
        on_delete=models.CASCADE,
    )
    enrollment = models.OneToOneField(
        "schools.CourseEnrollment",
        related_name="review",
        # SET_NULL rather than CASCADE, so a real review survives the deletion
        # of a demo enrollment and only loses the course link: synthetic reviews
        # are removed through their own registry entry.
        on_delete=models.SET_NULL,
        null=True,
        blank=True,
    )
    author = models.ForeignKey(
        settings.AUTH_USER_MODEL,
        related_name="school_reviews",
        on_delete=models.SET_NULL,
        null=True,
        blank=True,
    )
    author_name = models.CharField(max_length=255)
    # Copied from the author's account, which holds a sign-in provider's picture address.
    author_avatar_url = models.URLField(max_length=500, blank=True)
    category = models.ForeignKey(
        "licensing.LicenseCategory",
        related_name="school_reviews",
        on_delete=models.PROTECT,
    )
    rating = models.PositiveSmallIntegerField(
        default=5,
        validators=[MinValueValidator(1), MaxValueValidator(5)],
    )
    date = models.DateField(default=timezone.localdate)
    comment = models.TextField(blank=True)
    status = models.CharField(
        max_length=20,
        choices=SchoolReviewStatus.choices,
        default=SchoolReviewStatus.PUBLIC,
    )

    class Meta:
        ordering = ("-date", "-id")
        indexes = [
            models.Index(fields=("school", "status")),
            models.Index(fields=("author", "status")),
        ]

    def __str__(self) -> str:
        return f"{self.author_name} - {self.school.name} ({self.rating})"
