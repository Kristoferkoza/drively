import uuid

from django.core.validators import MaxValueValidator, MinValueValidator
from django.db import models


class SchoolReview(models.Model):
    uuid = models.UUIDField(default=uuid.uuid4, unique=True, editable=False)
    school = models.ForeignKey(
        "schools.DrivingSchool",
        related_name="reviews",
        on_delete=models.CASCADE,
    )
    author_name = models.CharField(max_length=255)
    author_avatar_url = models.URLField(blank=True)
    category = models.ForeignKey(
        "licensing.LicenseCategory",
        related_name="school_reviews",
        on_delete=models.PROTECT,
    )
    rating = models.PositiveSmallIntegerField(
        default=5,
        validators=[MinValueValidator(1), MaxValueValidator(5)],
    )
    date = models.DateField()
    comment = models.TextField(blank=True)
    is_public = models.BooleanField(default=True)

    class Meta:
        ordering = ("-date", "-id")

    def __str__(self) -> str:
        return f"{self.author_name} - {self.school.name} ({self.rating})"
