from django.db import models


class DriverZonePostKind(models.TextChoices):
    EDUCATIONAL_MATERIAL = "EDUCATIONAL_MATERIAL", "Materiał edukacyjny"
    LEGAL_UPDATE = "LEGAL_UPDATE", "Aktualność prawna"
    JOB_OFFER = "JOB_OFFER", "Oferta pracy"


class DriverZoneJobOfferType(models.TextChoices):
    DRIVER_CATEGORY_B = "DRIVER_CATEGORY_B", "Kierowca kat. B"
    DELIVERY_DRIVER = "DELIVERY_DRIVER", "Dostawca"
    COURIER = "COURIER", "Kurier"
    VAN_DRIVER = "VAN_DRIVER", "Kierowca busa"
    DRIVER_CATEGORY_C = "DRIVER_CATEGORY_C", "Kierowca kat. C"
    DRIVER_CATEGORY_CE = "DRIVER_CATEGORY_CE", "Kierowca C+E"
    BUS_DRIVER = "BUS_DRIVER", "Kierowca autobusu"
    INTERNATIONAL_TRANSPORT = (
        "INTERNATIONAL_TRANSPORT",
        "Transport międzynarodowy",
    )
    LOCAL_TRANSPORT = "LOCAL_TRANSPORT", "Transport lokalny"
    SEASONAL_WORK = "SEASONAL_WORK", "Praca sezonowa"
    INTERNSHIP = "INTERNSHIP", "Staż/praktyka"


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
