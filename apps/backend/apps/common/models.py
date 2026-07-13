from django.contrib.contenttypes.fields import GenericForeignKey
from django.contrib.contenttypes.models import ContentType
from django.db import models


class DemoSeedRecord(models.Model):
    """Registry row linking a synthetic seed target to the object it created.

    Only rows explicitly registered here are ever treated as synthetic data,
    so real school/course data is never at risk during scenario cleanup.
    """

    scenario_key = models.CharField(max_length=255, db_index=True)
    run_id = models.CharField(max_length=64, blank=True, default="")
    content_type = models.ForeignKey(ContentType, on_delete=models.CASCADE)
    object_id = models.PositiveBigIntegerField()
    content_object = GenericForeignKey("content_type", "object_id")
    created_at = models.DateTimeField(auto_now_add=True)

    class Meta:
        ordering = ("scenario_key", "id")
        constraints = [
            models.UniqueConstraint(
                fields=("content_type", "object_id"),
                name="uniq_demo_seed_record_target",
            ),
        ]
        indexes = [
            models.Index(fields=("scenario_key",), name="demo_seed_record_scenario_idx"),
        ]

    def __str__(self) -> str:
        return f"{self.scenario_key} -> {self.content_type}#{self.object_id}"
