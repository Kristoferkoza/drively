"""The product name in one place, and every technical key derived from it.

The name is provisional and will change, so a rename has to be one edit here
rather than a sweep through the backend. Everything a user can read and every
brand-derived identifier (cookie names, the mobile deep link scheme, logger
namespaces, the demo mail domain) reads from this module.

Importable from ``config.settings`` on purpose: it touches neither Django
settings nor a model, so a setting default may derive from it.

Some names stay literal, deliberately, because they are persisted outside the
code and a rename must not move them quietly: the PostgreSQL role
``drively_app`` that every row level security policy names, the database, user
and volume names in ``docker-compose.yml``, the ``drively-premium`` product
code, the ``DRIVELY_PARTNER`` stored enum value, the ``DRIVELY_*`` environment
variables and the migrations that already ran.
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
