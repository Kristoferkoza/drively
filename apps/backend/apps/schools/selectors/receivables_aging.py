"""What the school is owed, and for how long it has been owed it.

Five buckets, an amount and a number of students in
each, and a link to exactly those students.

**The spec's precondition is already met.** It is marked "wymaga modelu
naleznosci i rat" because it was written before one existed; `CourseInstallment`
now carries `due_on`, so this needs no migration and no invented due date.

**A failed payment is not a debt, and this report cannot confuse the two**,
which is the warning the spec spends its last sentence on. The numbers here come
only from the agreed instalment schedule and its `paid_at`: a card that was
declined at the gateway never appears, because a declined attempt does not change
what was agreed or what has been settled. The two live in different models and
this one reads only the second.

**The buckets are date ranges, defined once.** `bucket_date_range` produces them
for both the report and the student-list drill-down, so a bucket reading eleven
students opens a list of eleven. The same reason as the pipeline in slice 1: a
count that disagrees with the list it links to is worse than no link.

**A student is counted once per bucket, not once per instalment.** Somebody with
three overdue instalments in the same bucket is one person the office has to
call. The amount is the opposite: it sums every instalment, because that is the
money.
"""

from dataclasses import dataclass
from datetime import date, timedelta

from django.db.models import Q
from django.utils import timezone

from ..models import CourseInstallment
from .analytics_scope import enrollment_reach


@dataclass(frozen=True)
class AgingBucket:
    code: str
    label: str
    # Whole days past `due_on`, inclusive. `None` on either side means open.
    min_days_overdue: int | None
    max_days_overdue: int | None


BUCKETS: tuple[AgingBucket, ...] = (
    AgingBucket("NOT_DUE", "Niewymagalne", None, 0),
    AgingBucket("OVERDUE_1_7", "1-7 dni po terminie", 1, 7),
    AgingBucket("OVERDUE_8_30", "8-30 dni po terminie", 8, 30),
    AgingBucket("OVERDUE_31_60", "31-60 dni po terminie", 31, 60),
    AgingBucket("OVERDUE_60_PLUS", "Powyżej 60 dni po terminie", 61, None),
)

BUCKETS_BY_CODE = {bucket.code: bucket for bucket in BUCKETS}
BUCKET_CODES = frozenset(BUCKETS_BY_CODE)


def resolve_bucket_code(raw_value) -> str | None:
    """The drill-down parameter, accepted only when it names a real bucket."""

    if not raw_value:
        return None
    code = str(raw_value).strip().upper()
    return code if code in BUCKET_CODES else None


def bucket_date_range(bucket: AgingBucket, today: date) -> tuple[date | None, date | None]:
    """The `due_on` window this bucket covers, as an inclusive pair.

    Older debt means an earlier due date, so the bounds swap: the *maximum* days
    overdue produces the *earliest* date. Getting that backwards is the easiest
    way to write an aging report that silently reports empty buckets, so it is
    done once here and used by both callers.
    """

    earliest = (
        today - timedelta(days=bucket.max_days_overdue)
        if bucket.max_days_overdue is not None
        else None
    )
    latest = (
        today - timedelta(days=bucket.min_days_overdue)
        if bucket.min_days_overdue is not None
        else None
    )
    return earliest, latest


def bucket_condition(bucket: AgingBucket, today: date, *, prefix: str = "") -> Q:
    """The unpaid instalments this bucket holds, as a queryset condition.

    `prefix` lets the same condition be applied from the student side
    (`installments__`) as from the instalment side (no prefix).
    """

    earliest, latest = bucket_date_range(bucket, today)
    condition = Q(**{f"{prefix}paid_at__isnull": True})
    if earliest is not None:
        condition &= Q(**{f"{prefix}due_on__gte": earliest})
    if latest is not None:
        condition &= Q(**{f"{prefix}due_on__lte": latest})
    return condition


def apply_receivables_bucket_filter(queryset, bucket_code: str | None, *, today=None):
    """The drill-down: students holding at least one instalment in this bucket.

    `distinct()` is not decoration. The join is multi-valued, so a student with
    three overdue instalments would otherwise appear three times, and the list
    would disagree with a count that treats them as one person to call.
    """

    if not bucket_code:
        return queryset
    bucket = BUCKETS_BY_CODE[bucket_code]
    today = today or timezone.localdate()
    return queryset.filter(bucket_condition(bucket, today, prefix="installments__")).distinct()


def _days_overdue(due_on: date, today: date) -> int:
    return (today - due_on).days


def _bucket_for(days_overdue: int) -> AgingBucket:
    for bucket in BUCKETS:
        above_floor = bucket.min_days_overdue is None or days_overdue >= bucket.min_days_overdue
        below_ceiling = bucket.max_days_overdue is None or days_overdue <= bucket.max_days_overdue
        if above_floor and below_ceiling:
            return bucket
    # Unreachable while the buckets tile the whole line, which the test suite
    # asserts directly. Falling back to the oldest bucket rather than dropping
    # the row keeps the totals honest if that ever stops being true.
    return BUCKETS[-1]


def build_receivables_aging(membership, *, today=None) -> dict:
    today = today or timezone.localdate()

    # An instalment owns no scope of its own; the enrolment behind it does.
    rows = CourseInstallment.objects.filter(
        enrollment__in=enrollment_reach(membership),
        paid_at__isnull=True,
    ).values_list("enrollment_id", "amount", "due_on")

    amounts = dict.fromkeys(BUCKET_CODES, 0)
    students: dict[str, set[int]] = {code: set() for code in BUCKET_CODES}
    installment_counts = dict.fromkeys(BUCKET_CODES, 0)

    for enrollment_id, amount, due_on in rows:
        bucket = _bucket_for(_days_overdue(due_on, today))
        amounts[bucket.code] += amount
        installment_counts[bucket.code] += 1
        students[bucket.code].add(enrollment_id)

    buckets = [
        {
            "bucket": bucket.code,
            "label": bucket.label,
            "amount": amounts[bucket.code],
            # People, not instalments: three overdue instalments are one person
            # somebody has to call.
            "studentCount": len(students[bucket.code]),
            "installmentCount": installment_counts[bucket.code],
        }
        for bucket in BUCKETS
    ]

    overdue = [item for item in buckets if item["bucket"] != "NOT_DUE"]
    return {
        "asOf": today,
        "buckets": buckets,
        "totalAmount": sum(item["amount"] for item in buckets),
        "overdueAmount": sum(item["amount"] for item in overdue),
        # Distinct across the overdue buckets, because one person can be late on
        # two instalments of different ages and is still one person.
        "overdueStudentCount": len(
            set().union(
                *(students[item["bucket"]] for item in overdue),
            )
        ),
    }
