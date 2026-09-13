from django.db.models import Count

from apps.users.legal import (
    CURRENT_PRIVACY_VERSION,
    CURRENT_TERMS_VERSION,
    PRIVACY_DOCUMENT,
    TERMS_DOCUMENT,
)
from apps.users.models import User

UNKNOWN_VERSION_LABEL = "nieznana"


def _count_by_version(field: str, current: str) -> list[dict]:
    """How many active accounts sit on each stored version of one document.

    Counted in the database, because the report answers for every account and a Python loop over every row only looks the same on a demo database.
    """
    rows = (
        User.objects.filter(is_active=True)
        .values(field)
        .annotate(count=Count("id"))
        .order_by(field)
    )
    return [
        {
            # The empty string is an acceptance recorded before versions existed,
            # reported on its own row because those are the unaccounted accounts.
            "version": row[field] or UNKNOWN_VERSION_LABEL,
            "count": row["count"],
            "isCurrent": row[field] == current,
        }
        for row in rows
    ]


def get_legal_consent_report() -> dict:
    terms = _count_by_version("terms_accepted_version", CURRENT_TERMS_VERSION)
    privacy = _count_by_version("privacy_accepted_version", CURRENT_PRIVACY_VERSION)

    return {
        "documents": [
            {
                "document": TERMS_DOCUMENT,
                "currentVersion": CURRENT_TERMS_VERSION,
                "versions": terms,
                "pendingCount": sum(row["count"] for row in terms if not row["isCurrent"]),
            },
            {
                "document": PRIVACY_DOCUMENT,
                "currentVersion": CURRENT_PRIVACY_VERSION,
                "versions": privacy,
                "pendingCount": sum(row["count"] for row in privacy if not row["isCurrent"]),
            },
        ],
    }
