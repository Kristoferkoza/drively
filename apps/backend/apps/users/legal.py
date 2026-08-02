"""Which version of the legal documents an account has agreed to (L26-OPER-03).

Until this module existed the backend stored *when* somebody accepted the terms
and the privacy policy, and nothing about *what* they accepted. The version
number lived in the web content file alone, so the first edit to either document
would have left every existing account holding an acceptance of a text nobody
could name. Article 7(1) GDPR asks the controller to demonstrate that consent
was given; a timestamp on its own demonstrates that something happened.

The versions below are the source of truth. Raising one here is what forces
everybody who accepted the older text to accept the new one, which is the whole
mechanism: there is no separate switch to remember to flip.
"""

TERMS_DOCUMENT = "terms"
PRIVACY_DOCUMENT = "privacy"

# Keep in step with the documents themselves:
# apps/web/src/app/(landing)/regulamin/lib/content.tsx (termsMeta.version)
# apps/web/src/app/(landing)/polityka-prywatnosci/lib/content.tsx
CURRENT_TERMS_VERSION = "1.0"
CURRENT_PRIVACY_VERSION = "1.0"

CURRENT_VERSIONS = {
    TERMS_DOCUMENT: CURRENT_TERMS_VERSION,
    PRIVACY_DOCUMENT: CURRENT_PRIVACY_VERSION,
}


def get_pending_legal_documents(user) -> list[str]:
    """The documents this account still owes an acceptance for.

    An empty stored version means an account that accepted before versions were
    recorded. It is deliberately treated as pending rather than backfilled to
    the current number: writing "1.0" into those rows would manufacture the very
    proof the audit found missing.
    """
    pending = []
    if user.terms_accepted_version != CURRENT_TERMS_VERSION:
        pending.append(TERMS_DOCUMENT)
    if user.privacy_accepted_version != CURRENT_PRIVACY_VERSION:
        pending.append(PRIVACY_DOCUMENT)
    return pending
