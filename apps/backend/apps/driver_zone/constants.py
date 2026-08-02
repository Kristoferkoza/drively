# Reading the driver zone shares the catalogue's budget (L26-DZ-04). Both are
# public content reads served through one server-rendering address, so a second
# scope would only split the same traffic across two counters.
PUBLIC_CONTENT_THROTTLE_SCOPE = "public_discovery"

DRIVER_ZONE_PUBLICATION_COOLDOWN_SECONDS = 5 * 60
DRIVER_ZONE_AUTHOR_TRUSTED_PUBLISHED_POST_THRESHOLD = 3
DRIVER_ZONE_SUBMISSION_LIMITS = {
    "NEW_AUTHOR": {
        "EDUCATIONAL_MATERIAL": {"daily": 2, "monthly": 8},
        "JOB_OFFER": {"daily": 2, "monthly": 8},
    },
    "STANDARD_AUTHOR": {
        "EDUCATIONAL_MATERIAL": {"daily": 5, "monthly": 30},
        "JOB_OFFER": {"daily": 3, "monthly": 20},
    },
    "TRUSTED_AUTHOR": {
        "EDUCATIONAL_MATERIAL": {"daily": 10, "monthly": 80},
        "JOB_OFFER": {"daily": 8, "monthly": 50},
    },
}
DRIVER_ZONE_JOB_OFFER_DEFAULT_EXPIRY_DAYS = 30
DRIVER_ZONE_JOB_OFFER_RENEWAL_DAYS = 30
DRIVER_ZONE_JOB_OFFER_EXPIRY_REMINDER_DAYS = 7
DRIVER_ZONE_REPORT_AUTO_HIDE_THRESHOLD = 5

DRIVER_ZONE_MAX_INLINE_LINKS = 3
DRIVER_ZONE_BLOCKED_LINK_DOMAINS = (
    "bit.ly",
    "cutt.ly",
    "goo.gl",
    "is.gd",
    "ow.ly",
    "rebrand.ly",
    "shorturl.at",
    "t.co",
    "tinyurl.com",
)
DRIVER_ZONE_BLOCKED_SUBMISSION_PHRASES = (
    "100% zdasz",
    "bez egzaminu",
    "bez kursu i egzaminu",
    "gwarancja zdania",
    "kup prawo jazdy",
    "lewe dokumenty",
    "prawo jazdy bez egzaminu",
    "pewny egzamin",
    "załatwię prawo jazdy",
    "załatwimy prawo jazdy",
)
