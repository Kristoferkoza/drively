from decimal import Decimal

# The rate PRODUCT.md §2 promises, not a number chosen here. The code carried
# 1.50 while the product document and the ADR said 5, which is the kind of drift
# that is only ever found by adding up a real payout. A test pins both to the
# document so the two cannot part again (L26-PAY-10).
COURSE_ENROLLMENT_COMMISSION_RATE = Decimal("5.00")
SCHOOL_SERVICE_COMMISSION_RATE = Decimal("5.00")
DRIVER_ZONE_MATERIAL_COMMISSION_RATE = Decimal("10.00")
PLATFORM_COMMISSION_RATE = Decimal("0.00")
PROVIDER_FEE_RATE = Decimal("1.20")

# How far a webhook's own timestamp may be from ours before the event is refused
# (L26-SEC-11). Wide enough for a slow provider and a clock that drifts, short
# enough that a captured request is worthless by the time it is used.
DEMO_WEBHOOK_TOLERANCE_SECONDS = 300

THEORY_ACCESS_ENTITLEMENT = "theory.full_access"
PREMIUM_ACCESS_ENTITLEMENT = "premium.full_access"
COURSE_ENROLLMENT_PRODUCT_CODE = "course-enrollment"
SCHOOL_SERVICE_PRODUCT_CODE = "school-service"
DRIVER_ZONE_MATERIAL_PRODUCT_CODE = "driver-zone-material-lifetime"
