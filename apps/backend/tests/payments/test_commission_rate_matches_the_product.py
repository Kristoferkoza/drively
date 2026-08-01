"""L26-PAY-10: the commission the code charges is the one the product promises.

`PRODUCT.md` §2 and the ADR of 2026-07-21 both say 5%. `payments/constants.py`
said 1.50, and nothing compared the two, so the drift stayed invisible until
someone added up a real payout: on a 4500 zł course that is 225 zł against
67.50 zł, per enrollment.

The document is the source. It lives outside this container, which only mounts
`apps/backend`, so the comparison against it is
`scripts/claude/validate-commission-rate.mjs` and it runs in the local gate. What
this file pins is everything reachable from in here: one rate for what a school
sells, and a catalogue that describes the rate it actually charges.
"""

from apps.payments.catalog import DEFAULT_COMMISSION_POLICIES
from apps.payments.choices import PaymentProductType
from apps.payments.constants import (
    COURSE_ENROLLMENT_COMMISSION_RATE,
    SCHOOL_SERVICE_COMMISSION_RATE,
)

SCHOOL_SOLD = (PaymentProductType.COURSE_ENROLLMENT, PaymentProductType.SCHOOL_SERVICE)


def format_percent(rate) -> str:
    """`5.00` reads as "5%" in Polish copy, `1.50` as "1,5%"."""

    text = f"{rate.normalize():f}"
    return f"{text.replace('.', ',')}%"


def test_a_school_service_is_charged_the_same_rate_as_a_course():
    # One rate for what a school sells through Drively. A second number here
    # would be a second promise, and neither PRODUCT.md nor the ADR makes one.
    assert SCHOOL_SERVICE_COMMISSION_RATE == COURSE_ENROLLMENT_COMMISSION_RATE


def test_the_default_policies_charge_the_rate_from_constants():
    by_product = {policy["product_type"]: policy for policy in DEFAULT_COMMISSION_POLICIES}

    assert by_product[PaymentProductType.COURSE_ENROLLMENT]["rate"] == (
        COURSE_ENROLLMENT_COMMISSION_RATE
    )
    assert by_product[PaymentProductType.SCHOOL_SERVICE]["rate"] == SCHOOL_SERVICE_COMMISSION_RATE


def test_the_catalogue_text_names_the_rate_it_charges():
    """A school reads this sentence when deciding whether to sell here.

    The description said "1,5%" for as long as the constant did, so the copy was
    right about a wrong number. Tying it to the constant keeps the sentence from
    outliving the next change.
    """

    by_product = {policy["product_type"]: policy for policy in DEFAULT_COMMISSION_POLICIES}

    for product_type in SCHOOL_SOLD:
        policy = by_product[product_type]
        percent = format_percent(policy["rate"])
        assert percent in policy["metadata"]["description"], policy["metadata"]["description"]
