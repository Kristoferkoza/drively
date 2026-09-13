"""The product name in one place, and every technical key derived from it.

The name is provisional, so a rename is one edit here rather than a sweep, and it imports nothing from Django so a setting default may derive from it; the names persisted outside the code stay literal, a rename having to move them deliberately: the PostgreSQL role every policy names, the compose volumes, the stored enum values, the environment variables and the migrations that already ran.
"""

BRAND_NAME = "Drively"

# The lowercase, ASCII-only form, used wherever the brand sits inside a
# technical identifier instead of inside copy.
BRAND_SLUG = "drively"

BRAND_DOMAIN = f"{BRAND_SLUG}.pl"

# The domain the demo seed hands its personas, and the one notification mail
# refuses to write to: a seeded persona is not a person, so a delivery to one is
# a bug worth blocking rather than a message worth sending.
DEMO_EMAIL_DOMAIN = f"{BRAND_SLUG}.com"

# The two logger namespaces configured in ``config.settings.LOGGING``. A logger
# named by a literal in one module and by a constant in another splits the
# stream in two the day the name changes, and nothing reports that it happened.
EVENTS_LOGGER = f"{BRAND_SLUG}.events"
REQUEST_LOGGER = f"{BRAND_SLUG}.request"
