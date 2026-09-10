"""The one sentence naming where the questions come from.

The owner's decision of 2026-09-09 (`docs/backlog/teoria/theory-l01-l05-offline.md`,
L26-THEORY-L01) is to serve the ministry's catalogue online with an attribution
rather than to ask anyone for a licence. The sentence is therefore a legal
statement, not decoration, and it is built here so that the web and the mobile
app cannot drift apart on its wording.

The version is shown the way the ministry names its own files
(KATALOG_..._072026.xlsx), because that is what a reader can match against
gov.pl; the database keeps it the other way round, as 2026-07.
"""

from .models import QuestionCatalogRelease

ATTRIBUTION_TEMPLATE = "Pytania: Ministerstwo Infrastruktury, katalog z gov.pl, wersja {version}"


def format_catalog_version(version: str) -> str:
    """RRRR-MM as stored, MMRRRR as the ministry writes it."""

    year, month = version.split("-")
    return f"{month}{year}"


def build_catalog_attribution() -> str:
    """Raise QuestionCatalogRelease.DoesNotExist when nothing is published.

    A missing release means the deployment has no questions at all, so the
    honest answer is that there is nothing to attribute, not a sentence with a
    made-up version in it.
    """

    release = QuestionCatalogRelease.objects.current()
    if release is None:
        raise QuestionCatalogRelease.DoesNotExist
    return ATTRIBUTION_TEMPLATE.format(version=format_catalog_version(release.version))
