from apps.common.brand import DEMO_EMAIL_DOMAIN

# The documented password of the local demo accounts.
DEMO_PASSWORD = "StrongPass123!"  # noqa: S105
DEMO_DOMAIN = DEMO_EMAIL_DOMAIN

# The real Warsaw school from the public dataset that the default scenario runs on.
DEMO_MANAGED_SCHOOL_SLUG = "warszawa-autowera"

NEW_USER_EMAIL = f"new@{DEMO_DOMAIN}"
DEMO_USER_EMAIL = f"student@{DEMO_DOMAIN}"
THEORY_HEAVY_USER_EMAIL = f"theory-heavy@{DEMO_DOMAIN}"
ENROLLED_USER_EMAIL = f"enrolled@{DEMO_DOMAIN}"
PAPERWORK_USER_EMAIL = f"paperwork@{DEMO_DOMAIN}"
EXAM_READY_USER_EMAIL = f"exam-ready@{DEMO_DOMAIN}"
FAILED_EXAM_USER_EMAIL = f"failed-exam@{DEMO_DOMAIN}"
PASSED_USER_EMAIL = f"passed@{DEMO_DOMAIN}"
OWNER_USER_EMAIL = f"owner@{DEMO_DOMAIN}"
MANAGER_USER_EMAIL = f"manager@{DEMO_DOMAIN}"
INSTRUCTOR_USER_EMAIL = f"instructor@{DEMO_DOMAIN}"
INSTRUCTOR_TWO_SCHOOLS_USER_EMAIL = f"instructor-two-schools@{DEMO_DOMAIN}"
SUPPORT_USER_EMAIL = f"school-office@{DEMO_DOMAIN}"
PAYMENTS_STAFF_USER_EMAIL = f"payments-staff@{DEMO_DOMAIN}"
CANDIDATE_USER_EMAIL = f"candidate@{DEMO_DOMAIN}"
RECONSENT_USER_EMAIL = f"reconsent@{DEMO_DOMAIN}"
# Limited-role / empty-state staff personas: each demonstrates a
# narrowly scoped membership or an instructor with no lessons yet.
DOCS_CLERK_USER_EMAIL = f"office-docs@{DEMO_DOMAIN}"
PRICING_CLERK_USER_EMAIL = f"office-pricing@{DEMO_DOMAIN}"
IDLE_INSTRUCTOR_USER_EMAIL = f"instructor-new@{DEMO_DOMAIN}"
# Owner of the fresh school the seed creates with nothing in it: the
# one panel whose every list is empty.
FRESH_OWNER_USER_EMAIL = f"owner-new@{DEMO_DOMAIN}"
ADMIN_USER_EMAIL = f"admin@{DEMO_DOMAIN}"

# Addresses an older seed created, kept spelled out because they exist in
# databases seeded back then and this tuple is how they get cleaned up.
DEPRECATED_DEMO_EMAILS = (
    "student@drively.local",
    "fresh@drively.local",
    "perfect@drively.local",
    "manager@drively.local",
    "instructor@drively.local",
    "office@drively.local",
    "candidate@drively.local",
    "admin@drively.local",
)

DEMO_EMAILS = (
    NEW_USER_EMAIL,
    RECONSENT_USER_EMAIL,
    DEMO_USER_EMAIL,
    THEORY_HEAVY_USER_EMAIL,
    ENROLLED_USER_EMAIL,
    PAPERWORK_USER_EMAIL,
    EXAM_READY_USER_EMAIL,
    FAILED_EXAM_USER_EMAIL,
    PASSED_USER_EMAIL,
    OWNER_USER_EMAIL,
    MANAGER_USER_EMAIL,
    INSTRUCTOR_USER_EMAIL,
    INSTRUCTOR_TWO_SCHOOLS_USER_EMAIL,
    SUPPORT_USER_EMAIL,
    PAYMENTS_STAFF_USER_EMAIL,
    CANDIDATE_USER_EMAIL,
    ADMIN_USER_EMAIL,
)
