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
CURRENT_PRIVACY_VERSION = "1.1"

CURRENT_VERSIONS = {
    TERMS_DOCUMENT: CURRENT_TERMS_VERSION,
    PRIVACY_DOCUMENT: CURRENT_PRIVACY_VERSION,
}

# Marketing consent (QA-MAIL-004) is article 7(1)/7(3) GDPR consent, not a
# versioned document page like the two above, so it has no content file to
# stay in step with; raise the number by hand when the checkbox copy changes.
# Two surfaces, two audiences, two texts: bumping one must not silently
# invalidate consent nobody asked to re-collect on the other.
#
# apps/web/src/app/(dashboard)/profil/preferencje/lib/constants.ts
# ("Marketing i promocje" / "Oferty specjalne i nowości")
CURRENT_ACCOUNT_MARKETING_CONSENT_VERSION = "1.0"
# apps/web/src/app/(public)/dla-szkol-jazdy/components/SchoolLeadForm.tsx
# ("Chcę dostawać informacje o nowościach dla szkół (opcjonalnie)")
CURRENT_SCHOOL_LEAD_MARKETING_CONSENT_VERSION = "1.0"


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
