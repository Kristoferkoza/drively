"""Internal leakage report (AN-08 slice 2), for the Drively team only.

The panel is free and unconditional, so a school can consume the whole platform
and sell through its own channel for nothing. The North Star counts paid courses
but cannot see the ones **lost** to the direct channel. These selectors turn the
server-set ``CourseEnrollment.source`` (slice 1) into the three leakage signals
that are computable on today's schema.

Two more metrics from the spec, lead-to-direct and contact-without-checkout,
wait on ``L26-MKT-01`` and ``L26-FUNNEL-01`` and are reported here as waiting,
not faked into a false total.

Only REAL data is counted: anything registered as synthetic in ``DemoSeedRecord``
(the DATA-01 provenance mechanism) is excluded, so seed rows never pollute a
leakage figure. On a pre-launch, all-seed database the report is legitimately
near-empty, that is the honest state, not a bug.
"""

from datetime import timedelta

from django.contrib.contenttypes.models import ContentType
from django.db.models import Count
from django.db.models.functions import TruncMonth

from apps.common.db_scope import operator_scope
from apps.common.models import DemoSeedRecord
from apps.payments.choices import PaymentRefundStatus
from apps.payments.models import PaymentRefund

from ..models import (
    CourseEnrollment,
    CourseEnrollmentSource,
    DrivingLesson,
    SchoolCourseOffer,
)

# Report parameters are configuration, not code (spec §3). These are the
# starting values; a caller may override them.
DEFAULT_REBOOK_WINDOW_DAYS = 60
DEFAULT_PANEL_ONLY_WINDOW_DAYS = 90  # ~3 months; a report window, not a calendar month


def _synthetic_enrollment_ids():
    """Primary keys of enrollments registered as synthetic (DATA-01).

    An object is synthetic exactly when it has a ``DemoSeedRecord`` row; real
    data is never registered. Returned as a list so callers can reuse it in
    several ``exclude`` clauses without re-querying.
    """
    content_type = ContentType.objects.get_for_model(CourseEnrollment)
    return list(
        DemoSeedRecord.objects.filter(content_type=content_type).values_list(
            "object_id",
            flat=True,
        )
    )


def real_enrollments(synthetic_ids=None):
    """Enrollments that count toward leakage: real data only."""
    if synthetic_ids is None:
        synthetic_ids = _synthetic_enrollment_ids()
    return CourseEnrollment.objects.exclude(pk__in=synthetic_ids)


def build_source_structure(synthetic_ids=None):
    """Share of MARKETPLACE/SCHOOL_DIRECT/IMPORT in new enrollments.

    Per school with a monthly trend, plus a per-city and a platform rollup, so
    the reader can see both a single school drifting to its own channel and the
    aggregate the North Star cannot.
    """
    rows = (
        real_enrollments(synthetic_ids)
        .annotate(month=TruncMonth("created_at"))
        .values(
            "school__uuid",
            "school__name",
            "school__city",
            "month",
            "source",
        )
        .annotate(count=Count("id"))
        .order_by("school__name", "month")
    )

    def _empty_counts():
        return {source.value: 0 for source in CourseEnrollmentSource}

    schools: dict = {}
    cities: dict = {}
    platform = _empty_counts()

    for row in rows:
        school_uuid = str(row["school__uuid"])
        source = row["source"]
        count = row["count"]
        month = row["month"].date().isoformat() if row["month"] else None

        school = schools.setdefault(
            school_uuid,
            {
                "schoolUuid": school_uuid,
                "schoolName": row["school__name"],
                "city": row["school__city"],
                "totals": _empty_counts(),
                "months": {},
            },
        )
        school["totals"][source] += count
        month_bucket = school["months"].setdefault(month, _empty_counts())
        month_bucket[source] += count

        city = cities.setdefault(row["school__city"], _empty_counts())
        city[source] += count
        platform[source] += count

    def _with_total(counts):
        return {**counts, "total": sum(counts.values())}

    return {
        "schools": [
            {
                "schoolUuid": school["schoolUuid"],
                "schoolName": school["schoolName"],
                "city": school["city"],
                "totals": _with_total(school["totals"]),
                "months": [
                    {"month": month, **_with_total(counts)}
                    for month, counts in sorted(school["months"].items())
                ],
            }
            for school in schools.values()
        ],
        "cities": [
            {"city": city, **_with_total(counts)} for city, counts in sorted(cities.items())
        ],
        "platform": _with_total(platform),
    }


def find_cancel_and_rebook(
    reference_date,
    synthetic_ids=None,
    window_days=DEFAULT_REBOOK_WINDOW_DAYS,
):
    """A 14-day withdrawal followed by the same person rebooking direct.

    A succeeded refund on a course-enrollment checkout is the marketplace sale
    being unwound; if the same user then reappears at the same school as a
    SCHOOL_DIRECT enrollment within ``window_days``, that is the commission-free
    rebook the thesis warns about. The refund's checkout carries the buyer and
    the course offer (hence the school); the offer uuid is resolved to a school.

    ponytail: naive per-refund scan. Refund volume is tiny pre-launch and small
    for a periodic internal report; batch the offer/rebook lookups if it grows.
    """
    if synthetic_ids is None:
        synthetic_ids = _synthetic_enrollment_ids()

    refunds = (
        PaymentRefund.objects.filter(
            status=PaymentRefundStatus.SUCCEEDED,
            checkout_session__source_type="course_enrollment",
        )
        .select_related("checkout_session")
        .order_by("processed_at", "created_at")
    )

    # Resolve each refunded offer to its school once.
    offer_uuids = {
        refund.checkout_session.source_id for refund in refunds if refund.checkout_session.source_id
    }
    offer_school = {
        str(uuid): (school_uuid, school_name)
        for uuid, school_uuid, school_name in SchoolCourseOffer.objects.filter(
            uuid__in=offer_uuids
        ).values_list("uuid", "school__uuid", "school__name")
    }

    pairs = []
    per_school: dict = {}
    for refund in refunds:
        session = refund.checkout_session
        resolved = offer_school.get(session.source_id)
        if resolved is None:
            continue
        school_uuid, school_name = resolved
        refund_at = refund.processed_at or refund.created_at

        rebook = (
            real_enrollments(synthetic_ids)
            .filter(
                user_id=session.user_id,
                school__uuid=school_uuid,
                source=CourseEnrollmentSource.SCHOOL_DIRECT,
                created_at__gte=refund_at,
                created_at__lte=refund_at + timedelta(days=window_days),
            )
            .order_by("created_at")
            .first()
        )
        if rebook is None:
            continue

        pairs.append(
            {
                "schoolUuid": str(school_uuid),
                "schoolName": school_name,
                "refundedAt": refund_at.isoformat(),
                "rebookedAt": rebook.created_at.isoformat(),
                "daysBetween": (rebook.created_at - refund_at).days,
            }
        )
        counter = per_school.setdefault(
            str(school_uuid),
            {"schoolUuid": str(school_uuid), "schoolName": school_name, "count": 0},
        )
        counter["count"] += 1

    return {
        "pairs": pairs,
        "perSchool": sorted(per_school.values(), key=lambda entry: entry["count"], reverse=True),
    }


def find_panel_only_schools(
    reference_date,
    synthetic_ids=None,
    window_days=DEFAULT_PANEL_ONLY_WINDOW_DAYS,
):
    """Schools running lessons but selling nothing through the marketplace.

    Accepted by design (the panel is an acquisition hook), but it is a cost that
    has to be measured. A school is panel-only when it has lessons inside the
    window yet zero MARKETPLACE (real) enrollments in the same window.
    """
    if synthetic_ids is None:
        synthetic_ids = _synthetic_enrollment_ids()

    window_start = reference_date - timedelta(days=window_days)

    active_school_ids = set(
        DrivingLesson.objects.filter(starts_at__gte=window_start)
        .values_list("school_id", flat=True)
        .distinct()
    )
    marketplace_school_ids = set(
        real_enrollments(synthetic_ids)
        .filter(
            source=CourseEnrollmentSource.MARKETPLACE,
            created_at__gte=window_start,
        )
        .values_list("school_id", flat=True)
        .distinct()
    )

    panel_only_ids = active_school_ids - marketplace_school_ids
    if not panel_only_ids:
        return []

    return [
        {
            "schoolUuid": str(school_uuid),
            "schoolName": school_name,
            "city": city,
        }
        for school_uuid, school_name, city in DrivingLesson.objects.filter(
            school_id__in=panel_only_ids
        )
        .values_list("school__uuid", "school__name", "school__city")
        .distinct()
        .order_by("school__name")
    ]


# Metrics that need Phase 8 groundwork. Listed explicitly so the report never
# reads as complete when two of five signals are simply not computable yet.
WAITING_METRICS = [
    {
        "key": "leadToDirect",
        "label": "Lead skonsumowany bez prowizji",
        "blockedBy": "L26-MKT-01",
        "reason": "Wymaga rejestru leadów (MKT-01), którego jeszcze nie ma.",
    },
    {
        "key": "contactWithoutCheckout",
        "label": "Kontakt bez checkoutu",
        "blockedBy": "L26-FUNNEL-01",
        "reason": "Wymaga event logu ścieżki (FUNNEL-01), którego jeszcze nie ma.",
    },
]


def build_leakage_report(reference_date):
    """Assemble the internal leakage report for a given reference date.

    Wrapped in ``operator_scope`` as a whole rather than per query: every part
    of it is a platform-wide aggregate, and a tenant floor here would not
    protect a school from anything, it would report zero leakage everywhere
    (L26-SEC-09). Authorization is the view's ``IsAdminUser``, unchanged.
    """
    with operator_scope():
        synthetic_ids = _synthetic_enrollment_ids()
        return {
            "sourceStructure": build_source_structure(synthetic_ids),
            "cancelAndRebook": find_cancel_and_rebook(reference_date, synthetic_ids),
            "panelOnlySchools": find_panel_only_schools(reference_date, synthetic_ids),
            "waitingMetrics": WAITING_METRICS,
        }
