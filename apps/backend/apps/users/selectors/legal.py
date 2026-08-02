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

    Counted in the database rather than in Python: the whole point of the report
    is to answer for every account, and pulling ninety thousand rows to group
    them in a loop is a different, worse answer that happens to look the same on
    a demo database.
    """
    rows = (
        User.objects.filter(is_active=True)
        .values(field)
        .annotate(count=Count("id"))
        .order_by(field)
    )
    return [
        {
            # The empty string is what an acceptance recorded before versions
            # existed looks like. It is reported as its own row rather than
            # folded into the current version, because those accounts are
            # exactly the ones the audit could not account for.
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
