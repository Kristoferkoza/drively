from django.db import models


class DriverZonePostKind(models.TextChoices):
    EDUCATIONAL_MATERIAL = "EDUCATIONAL_MATERIAL", "Materiał edukacyjny"
    LEGAL_UPDATE = "LEGAL_UPDATE", "Aktualność prawna"
    JOB_OFFER = "JOB_OFFER", "Oferta pracy"


class DriverZoneJobWorkMode(models.TextChoices):
    LOCAL = "LOCAL", "Lokalna"
    NATIONAL = "NATIONAL", "Krajowa"
    INTERNATIONAL = "INTERNATIONAL", "Międzynarodowa"
    MIXED = "MIXED", "Mieszana"


class DriverZonePostStatus(models.TextChoices):
    PENDING = "PENDING", "Do weryfikacji"
    PUBLISHED = "PUBLISHED", "Opublikowany"
    REJECTED = "REJECTED", "Odrzucony"
    ARCHIVED = "ARCHIVED", "Zarchiwizowany"
