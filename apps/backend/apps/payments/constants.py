from decimal import Decimal

# The rate PRODUCT.md §2 promises rather than a number chosen here: the code
# once carried another, which is drift only a real payout would have found, and
# a test pins both to the document.
COURSE_ENROLLMENT_COMMISSION_RATE = Decimal("5.00")
SCHOOL_SERVICE_COMMISSION_RATE = Decimal("5.00")
PLATFORM_COMMISSION_RATE = Decimal("0.00")
PROVIDER_FEE_RATE = Decimal("1.20")

# How far a webhook's own timestamp may be from ours before the event is refused.
# Wide enough for a slow provider and a clock that drifts, short
# enough that a captured request is worthless by the time it is used.
DEMO_WEBHOOK_TOLERANCE_SECONDS = 300

THEORY_ACCESS_ENTITLEMENT = "theory.full_access"
# A started exam counts, finished or not. The guest path enforces the same one
# with a unique (guest_key_hash, started_local_date) in apps/theory/models.py,
# so raising this needs that constraint changed as well.
FREE_THEORY_EXAM_ATTEMPTS_PER_DAY = 1
PREMIUM_ACCESS_ENTITLEMENT = "premium.full_access"
COURSE_ENROLLMENT_PRODUCT_CODE = "course-enrollment"
SCHOOL_SERVICE_PRODUCT_CODE = "school-service"
