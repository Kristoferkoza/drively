"""The one sentence naming where the questions come from.

A legal statement rather than decoration, built here so web and mobile cannot drift apart on its wording, and the version reads the way the ministry names its own files so a reader can match it against gov.pl.
"""

from .models import QuestionCatalogRelease

ATTRIBUTION_TEMPLATE = "Pytania: Ministerstwo Infrastruktury, katalog z gov.pl, wersja {version}"


def format_catalog_version(version: str) -> str:
    """RRRR-MM as stored, MMRRRR as the ministry writes it."""

    year, month = version.split("-")
    return f"{month}{year}"


def build_catalog_attribution() -> str:
    """Raise QuestionCatalogRelease.DoesNotExist when nothing is published.

    A deployment with no release has no questions to attribute, so it says so rather than print a made-up version.
    """

    release = QuestionCatalogRelease.objects.current()
    if release is None:
        raise QuestionCatalogRelease.DoesNotExist
    return ATTRIBUTION_TEMPLATE.format(version=format_catalog_version(release.version))
