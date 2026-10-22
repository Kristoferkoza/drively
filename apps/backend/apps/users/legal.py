"""Which version of the legal documents an account has agreed to.

Art. 7(1) GDPR asks the controller to demonstrate what was consented to and a timestamp alone demonstrates only that something happened, so the versions below are the source of truth: raising one is what forces everybody holding the older text to accept the new one.
"""

TERMS_DOCUMENT = "terms"
PRIVACY_DOCUMENT = "privacy"

# The web pages render the same numbers beside the text (`termsMeta.version`,
# `privacyPolicyMeta.version`); scripts/claude/validate-legal-version-parity.mjs fails on drift.
CURRENT_TERMS_VERSION = "1.3"
CURRENT_PRIVACY_VERSION = "1.2"

CURRENT_VERSIONS = {
    TERMS_DOCUMENT: CURRENT_TERMS_VERSION,
    PRIVACY_DOCUMENT: CURRENT_PRIVACY_VERSION,
}

# Marketing consent has no content file to stay in step with, so the number is
# raised by hand when the checkbox copy changes. Two surfaces, two audiences,
# two texts: bumping one must not invalidate consent given on the other.
CURRENT_ACCOUNT_MARKETING_CONSENT_VERSION = "1.0"
# The checkbox in the web `SchoolLeadForm.tsx` reads: Chcę dostawać informacje o
# nowościach dla szkół (opcjonalnie).
CURRENT_SCHOOL_LEAD_MARKETING_CONSENT_VERSION = "1.0"


def consent_fields(now, documents=(TERMS_DOCUMENT, PRIVACY_DOCUMENT)) -> dict:
    """The user fields that record accepting ``documents`` at ``now``."""
    fields = {}
    for document in documents:
        # The version goes next to the timestamp, always together: a date
        # without the text it belongs to is the proof this module exists to keep.
        fields[f"{document}_accepted_at"] = now
        fields[f"{document}_accepted_version"] = CURRENT_VERSIONS[document]
    return fields


def get_pending_legal_documents(user) -> list[str]:
    """The documents this account still owes an acceptance for.

    An empty stored version is pending rather than backfilled, because writing a number into those rows would manufacture the proof that is missing.
    """
    pending = []
    if user.terms_accepted_version != CURRENT_TERMS_VERSION:
        pending.append(TERMS_DOCUMENT)
    if user.privacy_accepted_version != CURRENT_PRIVACY_VERSION:
        pending.append(PRIVACY_DOCUMENT)
    return pending
