# Analytics metrics data dictionary

This is the developer-facing definition for the four analytics metrics that
already exist in the school panel today. It exists so the same business
number is not computed differently on the dashboard, in finances and in a
CSV export. Every new analytics metric added under AN-001..AN-020 should get
an entry here in the same PR that implements it.

Global timezone note: the backend has a single fixed timezone,
`TIME_ZONE = "Europe/Warsaw"` with `USE_TZ = True`
(`apps/backend/config/settings.py`). There is no per-school timezone yet
(tracked by AN-002). All "current month" / "current year" grouping below
uses `django.utils.timezone.localdate()` / `localtime()`, i.e. Warsaw local
time, not UTC.

## Przychod miesieczny (monthly revenue)

**Question:** How much paid revenue did the school collect in each month of
the current year?

There are two call sites with one rule: `get_course_receipts` and
`sum_receipts_by_month` (`apps/schools/selectors/course_settlement.py`). A
paid instalment counts in the month of its `paid_at`, a checkout payment in
`COURSE_PAYMENT_PAID_STATUSES` counts net of refunds in the month of its
`paid_at`, and money paid before import has no date, so it reaches no month.
The two differ in their source queryset and in filter behavior.

### Dashboard KPI widget

- **Source:** `apps/schools/selectors/dashboard/finances.py:get_school_dashboard_finances`
- **Endpoint:** `GET /api/v1/schools/memberships/<school_uuid>/dashboard/` (`finances` field), served by `SchoolDashboardView` (`apps/schools/api/dashboard.py`)
- **Data source:** the reader's enrolments (`enrollment_reach(membership)`) with their payment and instalments, plus, only for a reader whose `data_scope` is `SCHOOL`, paid `CoursePayment` rows with no enrolment whose `course_offer` belongs to the school. A payment bought straight off an offer has no enrolment yet, so it belongs to nobody in particular and only a school-wide reader counts it; a reader limited to branches or to their own students sees the revenue of their enrolments
- **Formula:** `sum_receipts_by_month` over the receipts of those enrolments for the current year, plus the unenrolled payments grouped by `paid_at__month` as `amount - refunded_amount`. Revenue is net of refunds: the money arrived once, and a refund subtracts in the month the payment landed
- **Filters:** none besides current year; not affected by any UI filter
- **Exclusions:** `FAILED` payments, unpaid instalments, money paid before import, money from a previous year. A refund is **not** excluded, it is subtracted
- **School scoping:** the queryset is narrowed to the reader's data scope through `enrollment_reach`, as above; the view resolves the caller with `resolve_active_membership` (any active membership in the school), and the permission check happens in the selector, as the next line says
- **Zero vs no data:** always returns all 12 months (`Sty`..`Gru`); months without revenue are `0`, not omitted. If the caller's membership lacks any key in `FINANCE_VIEW_PERMISSION_KEYS` (`canViewFinances`, `canManageFinances`), the whole widget returns all-zero months instead of an error or `null` - a `0` here can mean "no revenue" or "no permission to see revenue."
- **Reference test:** `apps/backend/tests/schools/test_dashboard.py:test_school_dashboard_returns_card_data_for_manager` (asserts `response.data["finances"][<current month index>]["revenue"] == 3200`); `test_analytics_data_scope.py:test_the_dashboard_revenue_chart_counts_only_the_readers_money` covers instalments and the unenrolled payment per scope

### Finances page chart

- **Source:** `apps/schools/services/finance_reports.py:build_finance_monthly_revenue`
- **Endpoint:** `GET /api/v1/schools/memberships/<school_uuid>/finances/` (`monthlyRevenue` field), served by `SchoolFinanceOverviewView` (`apps/schools/api/finances.py`)
- **Data source:** `CourseEnrollment.objects.filter(school=school)` (`apps/schools/selectors/finances.py:get_school_finance_enrollments`), one row per enrollment with its linked payment, if any
- **Formula:** rows are pre-filtered by `apply_school_finance_filters` (search, `category`, payment `status`, `dateFrom`/`dateTo`) before this function runs; it then sums the receipts each row carries (`receipts`, from `get_course_receipts`, left out of the API by the payment serializer) per local month of the current year. The summary's `monthlyRevenue` is the current month of that sum, and its `totalRevenue` adds each row's `receivedAmount`, which includes money paid before import
- **Filters:** whatever the Finanse page filter bar sends (category, payment status, date range, search) - the chart reacts to the same filters as the payments table below it, unlike the dashboard version. The filters pick courses (by checkout status, by checkout `paid_at` or, without one, `started_at`), not receipts: a course that passes brings every receipt, instalments outside the date range included
- **Exclusions:** `FAILED` payments, unpaid instalments, money from other years; money paid before import counts in `totalRevenue` and in no month. A refund is subtracted, not excluded
- **School scoping:** `get_school_finance_enrollments(school)` filters directly by `enrollment.school`; endpoint requires `FINANCE_VIEW_PERMISSION_KEYS` via `get_school_finance_membership` (403 if the caller lacks it, not a zeroed payload)
- **Zero vs no data:** always returns all 12 months; months without matching revenue are `0`
- **Reference test:** `apps/backend/tests/schools/test_course_payment_refunds.py:test_finances_overview_has_no_summary_settlement_contradiction` (asserts the twelve months sum to `2600` after a full refund, so it fails if the formula reverts to gross `amount`). `test_managerial_finance.py:test_an_instalment_paid_this_month_is_revenue_on_every_card` reads an instalment in the summary, the chart, the category, the offer and the dashboard

## Podzial przychodu po kategoriach (revenue split by category)

**Question:** How is paid revenue distributed across license categories (A,
B, C, ...), and what does the school actually receive after platform and
provider fees?

- **Source:** `apps/schools/services/finance_reports.py:build_finance_category_totals`
- **Endpoint:** `GET /api/v1/schools/memberships/<school_uuid>/finances/` (`categoryTotals` field), same `SchoolFinanceOverviewView` request as the monthly revenue chart above, computed from the same pre-filtered `rows`
- **Data source:** same `CourseEnrollment` rows as the finances page monthly chart (`get_school_finance_enrollments` + `apply_school_finance_filters`)
- **Formula:** grouped by `enrollment.category` (the license category code). `outstandingAmount` accumulates for every row regardless of status; `revenue` adds each row's `receivedAmount` and `paymentsCount` its receipts (each paid instalment and a checkout in a paid status). `platformFeeAmount`, `providerFeeAmount` and `sellerAmount` accumulate only when `status` is in `COURSE_PAYMENT_PAID_STATUSES`: an instalment the school took itself carries no fee and nothing owed by the platform. `sellerAmount` is already net of both fees (QA-FIN-001), so the three add up to the checkout's net per row. Result is sorted by category code.
- **Filters:** same filter bar as the finances page (category, payment status, date range, search) - selecting one category in the filter reduces the breakdown to that one entry
- **Exclusions:** `paymentsCount` excludes `FAILED` payments and unpaid instalments, the fee and seller-amount totals also exclude instalments; `outstandingAmount` excludes nothing
- **Timezone:** not date-grouped, no timezone dependency beyond the `dateFrom`/`dateTo` filter parsing (`OptionalDateField` on `FinanceListQuerySerializer` in `apps/schools/serializers/queries.py`, plain `date`, no time component)
- **School scoping:** same as the finances page monthly chart above (`FINANCE_VIEW_PERMISSION_KEYS`, 403 if missing)
- **Zero vs no data:** categories with zero enrollments are absent from the list entirely (unlike the monthly chart, which always emits 12 months). An empty list means no enrollments matched the current filters, which the web `FinanceCategoryTotals` component renders as an explicit "Brak danych finansowych" empty state rather than a `0`
- **Reference test:** `apps/backend/tests/schools/test_finances.py:test_school_finances_overview_lists_payments_and_summaries`

## Rozklad ocen (rating distribution)

**Question:** How many reviews does the school have at each star rating
(1-5), across all review statuses?

- **Source:** `apps/schools/api/reviews.py:build_review_summary` (`ratingCounts` key)
- **Endpoint:** `GET /api/v1/schools/memberships/<school_uuid>/reviews/` (`summary.ratingCounts` field), served by `SchoolReviewListView`
- **Data source:** `SchoolReview.objects.filter(school=school)` (`apps/schools/api/reviews.py:get_school_review_queryset`), unfiltered: `SchoolReviewListView` passes this base queryset to `build_review_summary`, while the page filters narrow only the paginated list
- **Formula:** `queryset.values("rating").annotate(count=Count("id"))`, then reshaped into one entry per star from 5 down to 1
- **Filters:** none. The Opinie page filters (`search`/`szukaj`, `status`, `rating`/`ocena`, `category`/`kategoria`) narrow the list beside the chart, not the chart. The sibling `averageRating` reads the same unfiltered queryset, narrowed to public reviews
- **Exclusions:** none by status - unlike `averageRating`, `ratingCounts` includes public, pending and hidden reviews together (the UI states this explicitly: "Wykres obejmuje wszystkie opinie szkoly: publiczne, oczekujace i ukryte")
- **Timezone:** not date-grouped; no timezone dependency
- **School scoping:** queryset filtered by `school=membership.school`; endpoint requires `REVIEW_VIEW_PERMISSION_KEYS` (`canViewReviews`, `canManageReviews`) via `get_school_review_membership`, 403 if missing
- **Zero vs no data:** always returns all 5 rating buckets (5..1); a rating with no reviews is `count: 0`, not omitted
- **Reference test:** `apps/backend/tests/schools/test_reviews.py:test_school_reviews_list_supports_filters_summary_and_pagination` (asserts `rating_counts[5] == 1`)

There is also a simpler average-only summary on the owner dashboard
(`apps/schools/selectors/dashboard/reviews.py:get_school_dashboard_reviews`),
exposed as `reviews.averageRating` on `GET .../dashboard/`. It does not
expose a per-star distribution and is out of scope for this entry; do not
confuse it with `ratingCounts` above.

## Zdawalnosc (pass rate)

**Question:** What share of practical (WORD) state exam attempts ended in a
pass?

- **Source:** `apps/schools/selectors/pass_rate.py:calculate_pass_rate`, used by two call sites that share the same formula but different scopes:
  - `get_school_practical_exam_pass_rate` - single number, used on the owner dashboard reviews card (`reviews.passRate` on `GET .../dashboard/`)
  - `build_practical_exam_attempt_summary` - full breakdown, used on the Opinie -> Zdawalnosc page (`summary.passRate` on `GET /api/v1/schools/memberships/<school_uuid>/practical-exam-attempts/`, served by `SchoolPracticalExamAttemptListView`)
- **Data source:** `CourseExam` filtered to `school=school`, `kind=STATE`, `type=PRACTICAL`
- **Formula:** `calculate_pass_rate(passed, total) = round(passed / total * 100)` where `total` counts exams with `status in (PASSED, FAILED)` (`PRACTICAL_STATE_EXAM_RESULT_STATUSES`) and `passed` counts `status == PASSED`. `SCHEDULED` and `CANCELLED` attempts are counted separately in the list-page summary (`scheduledAttempts`, `cancelledAttempts`) but never enter the pass-rate denominator.
- **Scope on the list page:** `summary.scope` is always `school`; `breakdown.scope` is the reader's `data_scope` (`school`, `branches` or `own`), because the breakdown goes through `visible_to`. The web page labels each figure from these fields.
- **Filters:** the list-page endpoint returns the summary computed over the full school queryset (`get_practical_exam_attempt_queryset`), not over the paginated page or any query-param filter
- **Window on the list page:** the summary, the breakdown and the list cover attempts dated in the last `PASS_RATE_WINDOW_DAYS` (365) days, the training funnel's year (`practical_exam_window_filter`); an attempt without `scheduled_at` counts from `created_at`. The response carries it as `windowDays`. The dashboard number is not windowed.
- **Exclusions:** `kind=INTERNAL` exams (school-run mock exams) and non-practical (`THEORY`) state exams are excluded entirely - only WORD state practical exams count
- **Timezone:** not date-grouped; the window is measured from `timezone.now()`
- **School scoping:** queryset filtered by `school=membership.school`; the list endpoint requires `REVIEW_VIEW_PERMISSION_KEYS` via `get_school_quality_membership` (the same permission group as reviews - there is no separate "exams view" permission for this endpoint today), 403 if missing. The dashboard variant follows the review card's own zeroing behavior (see rating distribution section above): if the membership lacks `REVIEW_VIEW_PERMISSION_KEYS`, `get_school_dashboard_reviews` returns `passRate: 0` instead of an error.
- **Zero vs no data:** `calculate_pass_rate` returns `0` when `total_count <= 0`, so on the dashboard a school with zero completed practical state exams and a school with a genuine 0% pass rate are indistinguishable. On the list page `calculate_sampled_pass_rate` returns `null` for the summary and for each breakdown row under `PASS_RATE_MIN_SAMPLE` (5) results, the threshold the public profile applies too; the counts stay.
- **Reference test:** `apps/backend/tests/schools/test_exams.py:test_practical_exam_attempts_summary_uses_state_practical_results_only`

## Discovery funnel events (L26-FUNNEL-01)

Self-hosted event log, decided on 2026-07-16 over an external tool so no
third-party secrets enter the repository. Model: `apps.schools.models.FunnelEvent`.
Write path: `POST /api/v1/schools/public/funnel-events/`, open to anonymous
traffic because the first half of the funnel happens before anyone signs in.

### Event catalogue

Steps in the order a learner walks them. The catalogue lives in
`FunnelEventType` and this table is its only prose definition.

| Event               | Recorded when                            | Subject |
| ------------------- | ---------------------------------------- | ------- |
| `SEARCH_RESULTS`    | a result list is shown                   | none    |
| `SEARCH_NO_RESULTS` | filters produced an empty list           | none    |
| `SCHOOL_LISTED`     | a school is shown in a result list       | school  |
| `SCHOOL_OPENED`     | a school profile is opened               | school  |
| `OFFER_OPENED`      | an offer is opened                       | school  |
| `LEAD_SUBMITTED`    | an inquiry is sent from a school profile | school  |
| `CHECKOUT_STARTED`  | enrollment begins                        | school  |
| `ACCOUNT_CREATED`   | an account is created during the journey | none    |
| `PAYMENT_STARTED`   | payment is initiated                     | school  |
| `PAYMENT_SUCCEEDED` | payment is confirmed                     | school  |
| `PAYMENT_ABANDONED` | payment ends without confirmation        | school  |

Both terminal steps are recorded on purpose: a funnel that only counts success
cannot tell a step nobody reaches from a step everybody abandons.

`SCHOOL_LISTED` is the only per-school step that happens before any click, so
it is the only way a school can be told how many people saw it at all. One
result page produces one request carrying every school on it
(`schoolUuids`), because twenty beacons on a page the learner is waiting for
would be a measurement that slows down what it measures.

### Where the first three steps are emitted (L26-FUNNEL-02)

The write path has always accepted anonymous traffic, but until this row every
emitter lived under `app/(dashboard)`, behind `redirect('/logowanie')`. A
school's funnel therefore described people who already had an account and
called itself the funnel.

| Step            | Public tree                               | Signed-in tree                                                                                                                               |
| --------------- | ----------------------------------------- | -------------------------------------------------------------------------------------------------------------------------------------------- |
| `SCHOOL_LISTED` | `(public)/szkoly-jazdy/[citySlug]`        | `(dashboard)/wyszukiwarka/szkoly`                                                                                                            |
| `SCHOOL_OPENED` | `(public)/szkoly-jazdy/[citySlug]/[slug]` | `(dashboard)/wyszukiwarka/szkoly/[uuid]`                                                                                                     |
| `OFFER_OPENED`  | `(public)/.../kursy/[uuid]` (page view)   | `(dashboard)/wyszukiwarka/kursy/[uuid]` (page view, `FunnelStep` with the offer as `stepKey`) and `(dashboard)/.../CourseRow` (row selected) |

The two signed-in sends are one step only when they share a dedupe key. The key
is session, event, school and clock minute, not the offer
(`services/funnel_events.py:build_dedupe_key`), so selecting a row and opening
that offer's page in the same minute count once, the same pair across a minute
boundary counts twice, and two offers of one school opened in one minute count
once.

`OFFER_OPENED` always carries the school. It used to be sent with a category
and nothing else, so every row landed with `school=None` and no school could
see the step in its own report. `CourseRow` now takes `schoolUuid` as a
required prop rather than an optional one, because a prop that may be omitted
is a prop that will be.

Server-rendered pages are measured by `FunnelStep` and `FunnelImpressions`,
which render nothing. The page stays a server component and only the
measurement ships to the browser.

### Retention (L26-AN-04)

Rows are deleted **396 days (13 months)** after they occurred, by
`purge_expired_funnel_events`, which the scheduler runs daily. The table holds
no personal data - that is a property of its schema, not a promise - so the
window is not a privacy clock but an answer to unbounded growth. Thirteen
months rather than twelve because demand for driving courses is seasonal: a
twelve-month window stops being able to compare this April with last April
partway through April.

### The school-facing funnel (L26-AN-04)

`GET /api/v1/schools/memberships/{school}/analytics/funnel/` returns four
steps for **that school and no other**: shown in results, profile opened, offer
opened, paid enrolment. Owner's ruling of 2026-07-31: no market benchmark, because
with a dozen schools in a city an average is reversible to a single competitor.

Counts are **distinct sessions**, not rows. The last step is counted from
`CourseEnrollment` with `source=MARKETPLACE` rather than from an event: a
payment is in the ledger and a beacon is not, and a blocked script must never
cost the bottom of the funnel a sale that really happened. `isMeasured` is
false when nothing was recorded in the window, so "no answer yet" never renders
as "nobody came".

### Fields

| Column             | Meaning                                                                          |
| ------------------ | -------------------------------------------------------------------------------- |
| `event_type`       | one of the catalogue above                                                       |
| `occurred_at`      | when the step happened, Warsaw local time like every other metric here           |
| `is_authenticated` | public vs signed-in traffic, taken from the request and never from the payload   |
| `session_key`      | opaque per-visit token from the client; groups one journey and identifies nobody |
| `school`           | subject of the step, null where the step has none                                |
| `category`         | licence category code, when the step had one                                     |
| `dedupe_key`       | see below                                                                        |

### No personal data, by shape

There is no user, e-mail or IP column and none may be added. The moment a funnel
row identifies a person, every question asked of this table becomes a question
about that person, and the table is queried for aggregates by definition. The
request serializer has no free-text field either, so a client cannot leak an
address into the log even by accident.

`session_key` is deliberately useless outside the funnel: the client generates
it per visit and it maps to nothing.

### Deduplication

One row per `session_key` + `event_type` + subject + **minute**, hashed into the
unique `dedupe_key`. A page that re-renders, a client that retries and a learner
who reloads all produce the same step twice within seconds; counting each would
inflate every rate computed from this table. A minute is coarse enough to absorb
that and fine enough to keep a genuine second visit.

The endpoint answers `201` for a newly recorded step and `200` for one already
counted, so the deduplication is observable rather than silent.

## Etap kursu (course pipeline stage)

**Question:** Of the courses this school has open right now, where is each one
standing, how long has it stood there, and how many have stood there too long?

This is the AN-005 pipeline (`L26-AN-10`). It is a **snapshot**, and it is not
the same thing as the AN-007 training funnel, which follows a **cohort** forward
through time. Both answer "how far did people get" and they will not agree,
because they are not asking about the same people: the funnel counts everyone who
enrolled inside a window, this counts everyone whose course is open today.

- **Source:** `apps/schools/selectors/student_pipeline.py:build_student_pipeline`
- **Endpoint:** `GET /api/v1/schools/memberships/<school_uuid>/analytics/student-pipeline/`, served by `SchoolStudentPipelineView` (`apps/schools/api/analytics.py`)
- **Data source:** `CourseEnrollment.objects.filter(school=school)`, narrowed by `pipeline_scope` to `closed_at IS NULL OR closed_at >= <first day of the month 11 months back>`
- **Formula:** the ordered `STAGES` tuple is compiled into one SQL `CASE`, annotated as `pipeline_stage`. First match wins, so every course lands in exactly one stage. The conditions, in evaluation order:

| Stage                    | Condition                                                                                                                  | Clock starts at                                                               |
| ------------------------ | -------------------------------------------------------------------------------------------------------------------------- | ----------------------------------------------------------------------------- |
| `SUSPENDED_OR_CANCELLED` | `status=SUSPENDED` or `closure_reason=INTERRUPTED`                                                                         | `closed_at`                                                                   |
| `FINISHED`               | `status=INACTIVE` or `closure_reason=COMPLETED`                                                                            | `closed_at`                                                                   |
| `AWAITING_INSTRUCTOR`    | `waiting_for_instructor_q()`: `status=ACTIVE`, `assigned_instructor IS NULL` and `instructor_name=""`                      | `created_at`                                                                  |
| `AFTER_FAILED_EXAM`      | a `STATE` exam with `FAILED` and none with `PASSED`                                                                        | that exam's `scheduled_at`                                                    |
| `NEW`                    | course settlement `MISSING` (nothing received: no paid instalment, no checkout net of refunds, nothing paid before import) | `created_at`                                                                  |
| `PAYMENT`                | course settlement `OVERDUE` (an unpaid instalment past its due date)                                                       | `created_at`                                                                  |
| `FORMALITIES`            | no `ACCEPTED` PKK or no `ACCEPTED` medical certificate `CourseDocument`, and `practice_done <= 0`                          | first money in: `payment.paid_at`, else the first paid instalment's `paid_at` |
| `AWAITING_FIRST_LESSON`  | `practice_done <= 0`                                                                                                       | `assigned_instructor_at`                                                      |
| `EXAM_READY`             | `practice_done >= practice_required`                                                                                       | `last_lesson_at`                                                              |
| `ACTIVE_PRACTICE`        | everything else                                                                                                            | first `COMPLETED` lesson's `starts_at`                                        |

- **One waiting population.** `AWAITING_INSTRUCTOR` is evaluated before money, papers and a failed exam, so the stage counts exactly the courses the roster's "Bez instruktora" filter and tile, the dashboard tile and the waiting queue count: one predicate, `waiting_for_instructor_q()` in `selectors/enrollment_state.py`. Its clock is `created_at`, because an unpaid course waits too.
- **Driving beats paperwork.** A course with `practice_done > 0` is never in `FORMALITIES`: a learner already behind the wheel is in practice, missing papers or not (owner's decision of 2026-10-05).
- **Order matters twice.** `AFTER_FAILED_EXAM` sits above the practice stages on purpose: a failed state exam sends a student back behind the wheel, and without that placement the one group the office has to call would hide among ordinary practice. `STAGE_DISPLAY_ORDER` is a separate tuple, because the order a person reads the journey in is not the order the conditions have to be evaluated in.
- **`medianDaysInStage`:** the median of `now - <clock>` in whole days, computed in Python (`statistics.median`) rather than `PERCENTILE_CONT`, because the fast test lane is SQLite. It is **time since entering the stage**, never time since enrolment.
- **`measuredCount`:** how many courses in the stage carry that clock. A suspension that never closed the course has no `closed_at`, so it counts toward `count` and not toward the median. The web panel states the gap when `measuredCount < count` rather than presenting a partial median as a full one.
- **`overdueDays`:** a **product constant per stage**, not a school setting. AN-006 allows this explicitly until schools have enough history to set their own: 3 days for `NEW` (a sign-up nobody called goes and enrols elsewhere), 7 for `PAYMENT` and `AWAITING_INSTRUCTOR`, 14 for `FORMALITIES` and `AWAITING_FIRST_LESSON`, 30 for `EXAM_READY` and `AFTER_FAILED_EXAM`, 120 for `ACTIVE_PRACTICE`. The two terminal stages have `null`: nothing about a closed course is late. `overdueCount` counts only courses that have a clock, so it never exceeds `measuredCount`.
- **Filters:** none from the page. The report covers the enrolments in the reader's data scope (`enrollment_reach`), so a reader limited to branches or to their own students sees only those.
- **Exclusions:** courses closed more than about a year ago. Live courses are **never** excluded by age: a course nobody has touched in fourteen months is exactly the row this report exists to surface, and a window would hide it.
- **Timezone:** the window boundary uses `timezone.localtime(now).date()`, Warsaw local like every other metric here. The day counts are computed from aware datetimes and are timezone-independent.
- **School scoping:** the queryset is filtered by `school`; the endpoint resolves the caller through `get_school_student_membership`, the same gate as the rest of the analytics module.
- **Zero vs no data:** all ten stages are always present, in `STAGE_DISPLAY_ORDER`, with `count: 0` where empty. `medianDaysInStage` is `null` rather than `0` when nothing in the stage carries a clock, because "we do not know" and "they all arrived today" are different answers. `unclassifiedCount` is structurally zero while the last stage matches everything, and is sent anyway so a course silently falling out of the pipeline would be visible instead of reading as a smaller school.
- **Drill-down:** `GET .../students/?stage=<CODE>` filters the student list with **the same annotation**, via `apply_pipeline_stage_filter`. This is a correctness requirement, not a convenience: a stage reading 7 that opens a list of 5 is worse than no link, and `test_the_drill_down_returns_exactly_what_the_stage_counted` asserts the two agree stage by stage. The web panel reaches it as `/szkoly/<slug>/kursanci?etap=<CODE>`.
- **Not reported:** AN-005's "przejscie do nastepnego etapu". A snapshot cannot state a transition rate without stage-event history, which this module deliberately does not keep (the same ruling as `L26-AN-07`), and the cohort conversion that _can_ be stated is already delivered by the training funnel. Two numbers with one name is worse than one number.
- **Reference test:** `apps/backend/tests/schools/test_student_pipeline.py` (the partition and the drill-down agreement are asserted directly)

## Czas obslugi i SLA (service waiting times)

**Question:** How long does the school make people wait at each point where
somebody is waiting on it, and how often is that too long?

This is AN-006 (`L26-AN-10` slice 2/8). The spec names seven waits. **Six are
measurable from timestamps the product already writes; the seventh is reported
with `isMeasurable: false` and a reason** rather than omitted, because a report
that quietly drops the question it could not answer teaches the reader that
everything asked was answered.

- **Source:** `apps/schools/selectors/service_sla.py:build_school_sla`
- **Endpoint:** `GET /api/v1/schools/memberships/<school_uuid>/analytics/service-sla/`, served by `SchoolServiceSlaView` (`apps/schools/api/analytics.py`)
- **Window:** the last 90 days (`DEFAULT_WINDOW_DAYS`), reported back as `windowDays`; no client ever asked for another, so the query parameter went. An SLA answers "how are we doing lately"; a lifetime average hides a school that got worse last month. The window filters on the **start** of each interval.

| Metric                          | Clock starts                              | Clock stops                                                                       | Target       |
| ------------------------------- | ----------------------------------------- | --------------------------------------------------------------------------------- | ------------ |
| `OFFICE_FIRST_RESPONSE`         | `CourseEnrollment.created_at`             | earlier of `assigned_instructor_at` and the first non-student `CourseChatMessage` | 48 h         |
| `INSTRUCTOR_ASSIGNMENT`         | `CourseEnrollment.created_at`             | `assigned_instructor_at`                                                          | 72 h         |
| `FIRST_LESSON_AFTER_ASSIGNMENT` | `assigned_instructor_at`                  | first `COMPLETED` `DrivingLesson.starts_at`                                       | 336 h (14 d) |
| `CHAT_REPLY`                    | student message opening an unanswered run | next non-student message                                                          | 24 h         |
| `LESSON_DOCUMENTATION`          | `LessonOfficialEntry.ended_at`            | `locked_at`                                                                       | 24 h         |
| `NEGATIVE_REVIEW_RESPONSE`      | not recorded                              | not recorded                                                                      | none         |

- **Open intervals are counted, never skipped.** `medianHours` and `p90Hours` cover intervals that **ended**; `openCount` and `openOverdueCount` cover those that started in the window and have not. Reporting only the closed ones is the most flattering number an SLA report can produce, because the slowest case is the one still running. `openOverdueCount` is the number somebody acts on today.
- **`p90Hours` is nearest-rank**, not interpolated, computed in Python (the fast test lane is SQLite, which has no `PERCENTILE_CONT`). Nearest-rank always returns an observed value, so p90 is a wait somebody actually had, and it is defined for a single observation, which matters because a small school can have one document decision in a quarter.
- **`CHAT_REPLY` treats a run of student messages as one question.** Three messages in a row are one question asked three times, and the clock starts at the first of them: the wait began when the question did. A run nobody answered becomes an open interval. "School side" means "sender is not the enrollment's student", which stays correct when the office and the instructor both write, and needs no role lookup because the thread has exactly two sides.
- **`OFFICE_FIRST_RESPONSE` takes the earlier of two sources.** Assigning an instructor and writing in the thread are both the office reacting, and a metric that knew only one of them would report a school that assigns quickly but never writes as unresponsive.
- **`NEGATIVE_REVIEW_RESPONSE` is not measurable and says so.** `SchoolReview` records no internal reaction of any kind, and its only time field is a `DateField`, so even the start of the interval is known to the day rather than to the hour. Measuring it needs a recorded reaction first, which is a product change and not an analytics one.
- **Targets are product constants with written reasons**, which AN-006 allows explicitly until schools have history enough to set their own. The reasons live next to the numbers in `METRICS`.
- **Filters:** none besides the window.
- **Timezone:** all intervals are differences between aware datetimes, so they are timezone-independent. The window is `now - N days`, not a calendar boundary.
- **School scoping:** every queryset is filtered through the school (`enrollment__school` where the model has no direct FK); the endpoint resolves the caller through `get_school_student_membership`, the same gate as the rest of the analytics module. Note that `CourseChatMessage` and `CourseDocument` use `TenantScopedManager`, so this selector cannot be called outside a request without `global_scope()`.
- **Zero vs no data:** all seven metrics are always present. `medianHours` and `p90Hours` are `null` rather than `0` when nothing closed in the window. `isMeasured` is false when no interval of any kind started.
- **Reference test:** `apps/backend/tests/schools/test_service_sla.py` (mostly about open intervals and the chat pairing)

## Aging naleznosci (receivables by age)

**Question:** What is the school owed, how old is each part of it, and how many
people does it involve?

This is AN-011 (`L26-AN-10` slice 3/8). AN-011 is marked "wymaga modelu
naleznosci i rat" in the spec because it was written before one existed;
`CourseInstallment.due_on` now carries the due date, so this needs no migration
and no invented deadline.

- **Source:** `apps/schools/selectors/receivables_aging.py:build_receivables_aging`
- **Endpoint:** `GET /api/v1/schools/memberships/<school_uuid>/analytics/receivables-aging/`, served by `SchoolReceivablesAgingView` (`apps/schools/api/analytics.py`)
- **Data source:** `CourseInstallment` rows matching `unpaid_installment_q()` whose enrolment is in `enrollment_reach(membership)`. One query; the bucketing happens in Python.
- **Formula:** `days_overdue = (today - due_on).days`, then the first bucket whose bounds contain it.

| Bucket            | Days overdue | `due_on` range         |
| ----------------- | ------------ | ---------------------- |
| `NOT_DUE`         | up to 0      | `due_on >= today`      |
| `OVERDUE_1_7`     | 1..7         | `today-7 .. today-1`   |
| `OVERDUE_8_30`    | 8..30        | `today-30 .. today-8`  |
| `OVERDUE_31_60`   | 31..60       | `today-60 .. today-31` |
| `OVERDUE_60_PLUS` | 61 and up    | `due_on <= today-61`   |

- **An instalment due today is not overdue.** `NOT_DUE` is closed at 0 days, so the first day of lateness is the day after the due date.
- **The bounds swap, and the ranges are produced once.** Older debt means an _earlier_ due date, so a bucket’s maximum days-overdue produces its earliest date. Two paths read the same `BUCKETS` bounds: the report puts each instalment in a bucket in Python with `_bucket_for` on its days overdue, and the student-list drill-down filters with `bucket_condition`, which turns the bounds into a `due_on` range through `bucket_date_range`. `test_the_drill_down_returns_exactly_the_students_the_bucket_counted` pins that the two agree. Getting it backwards is the easiest way to write an aging report that quietly shows empty buckets.
- **A failed payment is not a debt.** This is the warning AN-011 spends its last sentence on. Every number here comes from the agreed instalment schedule and its `paid_at`; a card declined at the gateway lives in `CoursePayment` and never enters this report, because a declined attempt changes neither what was agreed nor what has been settled.
- **`studentCount` counts people, `amount` counts money.** Somebody with three overdue instalments in one bucket is one person the office has to call and three amounts to add up. `overdueStudentCount` is distinct across all four overdue buckets, because one person can be late on two instalments of different ages and is still one person.
- **Drill-down:** `GET .../students/?receivables=<BUCKET>` filters the roster with the same date range, through `apply_receivables_bucket_filter`, and applies `distinct()` because the instalment join is multi-valued. Without it a student with three overdue instalments would be listed three times and the list would disagree with the count. The web panel reaches it as `/szkoly/<slug>/kursanci?naleznosci=<slug>`, a Polish slug per bucket (`po-terminie-8-30` for `OVERDUE_8_30`, mapped in `kursanci/lib/constants.ts`), so the visible address stays Polish.
- **Filters:** none. The report always covers the whole school.
- **Exclusions:** paid instalments. There is no time window: debt does not stop being owed because it is old, and the oldest bucket is where the worst of it sits.
- **Timezone:** `due_on` is a `DateField` and `today` is `timezone.localdate()`, i.e. Warsaw local like every other metric here.
- **School scoping and permission:** the queryset is narrowed through `enrollment_reach(membership)`, and the endpoint resolves the caller with `get_school_finance_membership`, i.e. **`finances:view`**, not the wider student gate the rest of the analytics module uses. Every number in this payload is money, and serving it through the analytics gate would hand every outstanding balance to anybody who may read the roster. The web page renders `ForbiddenState` for a reader without it rather than an empty section.
- **Zero vs no data:** all five buckets are always present, in order, with `amount: 0` where empty.
- **Reference test:** `apps/backend/tests/schools/test_receivables_aging.py` (every bucket edge is asserted from both sides, and the finance gate has its own)

## Obraz zarzadczy finansow (managerial finance block)

**Question:** The half of AN-010 the finances page did not already answer:
what went back out, what people complained about, which offer earns, what a
course is worth on average, how much of the book runs on instalments, what the
extra services brought in, and what the operator still owes the school.

AN-010 says "**rozszerzyc** obecne finanse o", and that word decided the shape
of this entry. Half of its list is already on the page and already documented
above; delivering those numbers a second time would give a school two places
that answer the same question and eventually disagree. What is here is only
what was missing.

| AN-010 item                                                                                                | Where it lives                                     |
| ---------------------------------------------------------------------------------------------------------- | -------------------------------------------------- |
| przychod brutto i netto, kwota oplacona i nalezna, prowizje Drively                                        | `build_finance_summary` (documented above)         |
| przychod per kategoria                                                                                     | `build_finance_category_totals` (documented above) |
| wykres przychodu miesiecznego                                                                              | `build_finance_monthly_revenue` (documented above) |
| zaleglosci wg wieku                                                                                        | the aging entry above                              |
| zwroty i reklamacje, przychod per oferta, srednia wartosc zapisu, udzial rat, jazdy dodatkowe, rozliczenia | here                                               |

- **Source:** `apps/schools/selectors/managerial_finance.py:build_managerial_finance`
- **Endpoint:** `GET /api/v1/schools/memberships/<school_uuid>/finances/managerial/`, served by `SchoolManagerialFinanceView` (`apps/schools/api/finances.py`)
- **Filters:** **none, deliberately.** The finance overview reacts to the page filter bar; this block always describes the whole school. That is why it is a separate endpoint rather than more fields on the overview: mixing filtered and unfiltered figures in one payload is exactly the confusion recorded above between the dashboard revenue widget and the finances one. The panel heading states it in Polish so the reader is not left to infer it.

### zwroty (refunds)

- `CoursePayment.objects.filter(enrollment__school=school, refunded_amount__gt=0)`, summing `refunded_amount` and counting rows. `apps.payments` owns the refund ledger; `CoursePayment` mirrors it (FIN-01), and this reads the mirror because it is the one already scoped to a school.

### reklamacje (complaints)

- `PaymentComplaint` reached through `checkout_session__seller_account`, i.e. the school's `PaymentSellerAccount` (`source_type="school"`, `source_id=<school uuid>`).
- **Not folded into refunds.** A refund is money that went back; a complaint is somebody saying something is wrong, which may or may not end in one. Adding them would double-count every complaint resolved with a refund and hide every complaint that was **rejected**, which is the half a school most needs to see. `rejected` is therefore its own field.
- **The seller account is looked up, never created.** `ensure_school_seller_account` would create the row; a report must not write as a side effect of being opened, so a school that never sold anything reports zeros and no row appears.

### przychod per oferta (revenue by offer)

- Enrolments grouped by `course_offer`: `revenue` adds the settlement's `received` and `paymentsCount` the receipts of `get_course_receipts`, ordered by revenue. The category breakdown uses the same rule, so one amount carries one count in both cards.
- **Sorted by what it displays.** Summing gross and subtracting afterwards would order the list by a number the panel does not show, and an offer that sold well and was refunded would sit above one that kept its money.
- **Enrolments with no offer are excluded**, not grouped under a null key. A course the office created by hand has no offer, and a row labelled "Bez nazwy" holding every such course answers no question.
- The category breakdown above answers "which licence sells"; this answers "which of my offers sells", which is the question behind changing a price or retiring a variant.

### srednia wartosc zapisu i udzial rat

- `averageEnrollmentValue` = net paid revenue divided by **enrolments that actually paid**, not by every enrolment. A course the office created and nobody paid for is not a cheap course, it is an unpaid one, and putting it in the denominator would report an average below any price the school charges. `enrollmentCount`, `paidEnrollmentCount` and `partlyPaidEnrollmentCount` are all sent, so the gap stays visible instead of being averaged away. `paidEnrollmentCount` is paid in full and comes from `count_course_settlement` (`services/payments.py`), the function behind the finance summary's `paidCount`; `partlyPaidEnrollmentCount` is a course whose charge arrived and was then partly or fully refunded. The denominator is their sum, so a refund lowers the average rather than removing the course.
- `null` rather than `0` when nobody has paid: "no data" and "worth nothing" are different answers.
- `installmentShare` = enrolments with at least one `CourseInstallment`, over all enrolments, as a whole percent. Courses, not instalments: a six-instalment plan is one course on a payment plan.

### przychod z jazd dodatkowych (extra lessons)

- `SchoolServiceOrder` with `status=PAID`, split into `service_type=DRIVING_HOURS` and everything else.
- **Only driving hours count as extra lessons.** The same model covers medical exams, materials and car rental; folding them in would answer a different question than the one AN-010 asks. The rest is reported next to it as `otherServices` rather than hidden.

### rozliczenia (settlements)

- `PaymentPayout` for the school's seller account. `pending` covers `DRAFT` **and** `PENDING`: from the school's side an unsent payout and an unpaid one are the same thing, namely money it does not have yet. `paid` covers `PAID` only, so `CANCELLED` and `FAILED` land in neither.

- **School scoping and permission:** every queryset is filtered through the school or its seller account; the endpoint resolves the caller with `get_school_wide_finance_membership`, i.e. `finances:view` **and** a `SCHOOL` data scope. A narrower reader gets 403 `school_wide_scope_required` with a named reason, because payouts hang off the seller account, which knows no branches, and the finances page renders its own refusal state for this block (`isForbidden(managerial)`) while the rest of the page stays.
- **Timezone:** no date grouping, so no timezone dependency.
- **Reference test:** `apps/backend/tests/schools/test_managerial_finance.py`

## Planowanie pojemnosci (capacity plan)

**Question:** Over the next few weeks, does the school have enough instructor
hours for the hours it already owes its students, and if not, by how much?

This is AN-009 (`L26-AN-10` slice 5/8). The spec asks in as many words for
_"prosty, wyjasnialny obliczeniem, nie model ML"_, so every figure below is one
subtraction or one division and the payload carries its inputs next to the
answer. A forecast nobody can check is a forecast nobody will trust.

- **Source:** `apps/schools/selectors/capacity_planning.py:build_capacity_plan`
- **Endpoint:** `GET /api/v1/schools/memberships/<school_uuid>/analytics/capacity-plan/`, served by `SchoolCapacityPlanView`
- **Horizon:** 4 weeks from the current ISO week (`DEFAULT_HORIZON_WEEKS`), reported back as `horizonWeeks`; no client ever asked for another, so the query parameter went.

### Supply

- **Not re-derived.** `selectors/staff_workload.py:build_instructor_workload_rows` already turns the weekly schedule, the one-off exceptions and the leave entries into `availableHours`, `scheduledHours` and `freeHours`, and it is the definition the staff page shows. This module calls it once per week of the horizon and sums. A second definition would drift, and the two would disagree in front of the same person.
- **`effectiveFreeHours` = `freeHours` x (1 - cancellation rate).** Of the free hours a school books, a historically stable share evaporates. The discount is applied here rather than reported beside the raw number, because a reader handed a figure and a percentage will mostly not multiply them.
- **`cancellationRate`** = (`CANCELLED` + `NO_SHOW`) / (`COMPLETED` + `CANCELLED` + `NO_SHOW`) over lessons starting in the last **90 days**. `NO_SHOW` counts with `CANCELLED`: an hour nobody turned up for is as lost as an hour called off. `SCHEDULED` lessons are excluded, being neither yet. A `CANCELLED` lesson another lesson replaced (`rescheduled_from`) is a move, not a cancellation, and is in neither count, through `lesson_status_q` as in every other cancellation count: otherwise each reschedule would raise the rate and lower the supply. A school with no history gets `0.0`, not a guess.

### Demand

- **`outstandingHours`** = sum of `practice_required - practice_done` over enrolments that are `ACTIVE`, not closed, and still short of their required hours. Grouped by `category` for `categoryQueues`, ordered worst first.
- Finished and closed courses owe nothing and are excluded, which is why the head count in a queue is smaller than the roster.

### Answers

- **`balanceHours` = `effectiveSupplyHours` - `outstandingHours`.** Positive is a surplus, negative a shortfall. Exactly the two fields above it subtracted, so it can be checked by hand.
- **`weeksToClearBacklog`** = outstanding hours over the weekly effective supply. `null` when there is no supply at all: quoting a number would imply the backlog eventually clears, and with zero capacity it does not.
- **`estimatedDaysToFirstLesson`** = 7 x the index of the **first week in the horizon with any effective free hour**, so `0` means "this week". Deliberately not the time to clear the backlog: a new student needs one hour to start, not the queue to empty, and the other reading would quote months to somebody who could drive on Thursday. `null` when no week in the horizon has a free hour.
- **`instructorsNeedingRelief`** = instructors whose assigned-student queue is at least **1.5x the team median**. A ratio rather than a fixed count, because a school of four instructors and a school of forty have different normal queues. An empty list when the team is evenly loaded, and when the median is zero.
- **`categoriesWithoutVehicle`** = categories with hours owed and no vehicle that is both `is_active` and `status=ACTIVE`. **The fleet is a named ceiling, not a modelled one:** vehicles carry no availability calendar and no instructor link, so there is no honest way to turn them into hours. What is honest is the case where the availability hours are real and the capacity is zero because there is no working car, and no amount of scheduling fixes that.

- **Filters:** none besides the horizon.
- **Timezone:** the week boundary is ISO Monday in Warsaw local time (`week_start_for`), matching the staff workload view it borrows its supply from.
- **School scoping:** every queryset is filtered by the school, and then by the caller's reach. The instructor rows go through `apply_staff_scope`, the outstanding hours through `visible_enrollments` and the cancellation rate through `visible_lessons` (`selectors/analytics_scope.py`), so both sides of the balance describe the same people. A supply narrowed to one branch discounted by the whole school's waste would be two different readings multiplied together. **A caveat while the branch backfill is incomplete:** `DrivingLesson.branch` and `CourseEnrollment.branch` are nullable, and a row without one counts as outside every branch, so a branch reader on unfiled data sees supply above zero with no demand and no waste, i.e. a surplus that is not there. The endpoint uses `get_school_analytics_membership` (`finances:view` or `reviews:view`), not the student gate the sentence here used to name.
- **Cost:** one `build_instructor_workload_rows` call per week of the horizon, i.e. up to eight, each with its own prefetches. Acceptable at this size and worth knowing before the horizon is widened.
- **Zero vs no data:** the week list always has `horizonWeeks` entries. `weeksToClearBacklog` and `estimatedDaysToFirstLesson` are `null` rather than `0` when there is nothing to compute them from.
- **Reference test:** `apps/backend/tests/schools/test_capacity_planning.py` (mostly asserting an exact hour figure rather than its sign)

## Jakosc i opinie (review quality)

**Question:** How are the school's reviews _moving_ - the trend of the public
average, how many arrive, how many carry a comment, and how the licence
categories compare.

This is AN-012 (`L26-AN-10` slice 6/8). Half of AN-012 was already delivered by
`api/reviews.py:build_review_summary`, documented under "Rozklad ocen" above,
and is deliberately **not** delivered again here: the rating distribution and
the pending/hidden counts stay on the reviews page. Two places answering one
question is how a school ends up with two different numbers under one name.

| AN-012 item                                                                      | Where it lives                            |
| -------------------------------------------------------------------------------- | ----------------------------------------- |
| rozklad ocen, opinie oczekujace i ukryte                                         | `build_review_summary` (documented above) |
| trend sredniej, liczba nowych opinii, udzial z komentarzem, porownanie kategorii | here                                      |
| czas obslugi negatywnej opinii, kategorie problemow                              | **not measurable**, reported as such      |

- **Source:** `apps/schools/selectors/review_quality.py:build_review_quality`
- **Endpoint:** `GET /api/v1/schools/memberships/<school_uuid>/analytics/review-quality/`, served by `SchoolReviewQualityView`
- **Window:** the trend and the new-review counts cover the last **12 months** by calendar month, the same window as the other analytics series (`window_months` in `apps/schools/date_windows.py`): every month from the window start to the current one, a month without reviews included, and nothing dated after today. The lifetime totals (`reviewCount`, `withCommentCount`, `commentShare`, `byCategory`) are **not** windowed: an old review is still a review, and a comment share that changed because a month rolled over would be a bug, not a signal.

### trend sredniej

- Public reviews only (`status=PUBLIC`), grouped by `TruncMonth("date")`, `Avg("rating")` rounded to two places.
- A month without a public review is a point with `reviewCount: 0` and `averageRating: null`, never left out: a missing month put the months either side of it next to each other on the chart. Zero would misstate the average, so it is `null`, and the panel writes "brak opinii" there.
- **The same definition the reviews page uses.** Its `averageRating` is public-only too; a trend over a wider set would drift from a number one click away and nobody could tell which of the two was wrong.
- **Every point carries `reviewCount`.** An average over two reviews and one over sixty are the same kind of number and deserve very different trust. AN-012 does not ask for a confidence interval and none is invented, but an average with its sample hidden is not shown either.

### liczba nowych opinii

- The same monthly grouping and the same months over **every** status, a quiet month as `0`, because how many arrived is a different question from how they scored. This is why `newReviews[i].reviewCount` is usually larger than `trend[i].reviewCount`.

### udzial opinii z komentarzem

- `Count(filter=~Q(comment=""))` over all reviews, as a whole percent of `reviewCount`. `null` rather than `0` when the school has no reviews: 0% would read as "nobody writes anything".
- **Whether a comment exists, never what it says.** AN-012 rules out automatic sentiment analysis until there is real data and consent to process the text, and nothing in this module reads a comment body.

### porownanie kategorii

- Public reviews grouped by licence category, with both `reviewCount` and `averageRating`. The reviews page summary already counts reviews per category; the comparison AN-012 asks for needs the score, which is what this adds.

### Not measurable, and reported as such

- **`NEGATIVE_REVIEW_HANDLING_TIME`** - `SchoolReview` records no internal reaction of any kind, so the interval has no end. Slice 2/8 reports the same gap as `NEGATIVE_REVIEW_RESPONSE` in the SLA report, worded the same way so the two reports agree rather than appearing to disagree.
- **`PROBLEM_CATEGORIES`** - there is no manually assigned problem tag on a review. The only category a review carries is the **licence** category, and reading one as the other would put "kat. B" at the top of a list of complaints.
- Both are sent in the payload with their reason rather than omitted, so the panel can state which questions it is not answering.

- **Filters:** none.
- **Timezone:** `SchoolReview.date` is a `DateField`, so the month grouping needs no timezone conversion. This is the one metric in this document that does not depend on `localtime`.
- **School scoping and permission:** the queryset is filtered by `school`; the endpoint uses `get_school_review_membership` (`reviews:view`), the gate the reviews module itself carries, rather than the student gate the rest of the analytics module uses. The analytics page therefore renders this section only for a reader who has it.
- **Zero vs no data:** empty lists for a school with no reviews, and `commentShare: null`.
- **Reference test:** `apps/backend/tests/schools/test_review_quality.py`

## Flota (fleet report)

**Question:** What did each car actually do, which cars did nothing, and which
papers are about to expire?

This is AN-014 (`L26-AN-10` slice 7/8). Four of its eight items are measurable,
one is half-measurable and three are not - one of those because AN-014 itself
defers it.

| AN-014 item                                                                          | Here                                                           |
| ------------------------------------------------------------------------------------ | -------------------------------------------------------------- |
| godziny wykorzystania, liczba jazd, wygasajace dokumenty, wykorzystanie wg kategorii | yes                                                            |
| przestoje serwisowe                                                                  | **half**: how many cars are off the road now, not for how long |
| odwolania z niedostepnosci pojazdu, koszt serwisu, koszt na godzine                  | **no**, reported as unmeasurable                               |

- **Source:** `apps/schools/selectors/fleet_report.py:build_fleet_report`
- **Endpoint:** `GET /api/v1/schools/memberships/<school_uuid>/analytics/fleet/`, served by `SchoolFleetReportView`
- **Window:** the last 90 days (`DEFAULT_WINDOW_DAYS`), reported back as `windowDays`. A fleet question is about the season, not the lifetime of a car the school may have bought used.

### The `is_active` trap

**`SchoolVehicle.is_active` is not an independent flag.** `SchoolVehicle.save()`
overwrites it with `status == ACTIVE` on every write. Filtering the fleet on it,
which is the obvious thing to write, makes `inServiceCount` permanently zero and
hides a car sitting in the garage with a lapsed inspection, which is precisely
the row this report exists to surface. The selector therefore defines the fleet
as **everything not `RETIRED`** (`get_scoped_fleet`), and a test asserts the
difference. So `vehicleCount = activeCount + inServiceCount` by construction.
The counts come from `count_scoped_fleet`, which the school hub vehicles tile
reads too, so its `allCount` equals `vehicleCount` (branch-scoped, no retired cars).

### Utilisation

- Hours come from `Sum(ends_at - starts_at)` over **`COMPLETED`** lessons on a car of the scoped fleet, grouped per car, ordered busiest first. A retired car's hours are left out, so the listed and idle cars together are exactly `vehicleCount`. A scheduled lesson is an intention and a cancelled one is an hour the car did not work, so neither counts.
- A lesson with no `vehicle` belongs to no car and is excluded rather than grouped under a null key.
- `byCategory` aggregates the same per-car hours by licence category.
- `idleVehicles` **names** the cars that drove nothing in the window rather than only counting them: "three cars did nothing" is a question, "these three did" is something somebody can act on.

### Expiring documents

- Three dates per car: `inspection_valid_until`, `insurance_valid_until`, `autocasco_valid_until`. Each is reported as its own row, so one car can appear three times.
- Horizon **30 days**: long enough to book an inspection, short enough that the list stays worth reading.
- **Already-expired papers are included, with a negative `daysLeft`, and sort first.** A forward-looking list would drop a lapsed inspection exactly when it starts to matter.

### Not measurable, and reported as such

- **`VEHICLE_CANCELLATIONS`** - `DrivingLesson.cancellation_reason` is free text. Matching words in it would give a number that changes when somebody phrases a note differently, and a fleet report whose worst figure depends on spelling is worse than one that admits the gap. A structured reason code is a product change.
- **`SERVICE_COST`** - there is no cost data on a vehicle, and AN-014 anticipates this: it asks for the metric _"po wdrozeniu danych kosztowych"_.
- **`COST_PER_HOUR`** - the cost above divided by the hours below it. The hours are here; the cost is not, so the ratio cannot be.
- **Service downtime** is deliberately reported as `inServiceCount` and named "how many cars are off the road today" rather than "przestoje". `SchoolVehicleStatus.SERVICE` is a current state with no history behind it: the product knows a car is off the road, never since when or how often.

- **Filters:** none besides the window.
- **Timezone:** the window compares `starts_at__date` against a `localdate()`, Warsaw local like the rest of this document. The document dates are plain `DateField`s.
- **School scoping and permission:** every queryset is filtered by `school` and then narrowed to the reader: cars through `apply_branch_scope`, the way the fleet list is, and lessons through `apply_instructor_lesson_scope`, so a `BRANCHES` reader counts their branches' cars and lessons and an `OWN` reader counts their own lessons against the whole fleet. The endpoint uses `get_school_vehicle_membership` (`vehicles:view`), the gate the fleet module itself carries, rather than the student gate the rest of the analytics module uses.
- **Zero vs no data:** empty lists and zero counts for a school with no cars; the payload never omits a key.
- **Reference test:** `apps/backend/tests/schools/test_fleet_report.py` (including one that pins the `is_active` trap)

## Raport dokumentacji (documentation gaps)

**Question:** Which driven lessons were never written down, which entries are
unsigned, which courses could be exported today, and where the gaps sit.

This is AN-015 (`L26-AN-10` slice 8/8, the last of the eight report families
the row named). § 18 of Dz.U. 2018 poz. 1885 makes the lesson card a legal
record, so this is not a tidiness report: it is the difference between a
training register that can be filed and one that cannot.

- **Source:** `apps/schools/selectors/documentation_report.py:build_documentation_report`
- **Endpoint:** `GET /api/v1/schools/memberships/<school_uuid>/analytics/documentation/`, served by `SchoolDocumentationReportView`
- **Window:** the last 90 days (`DEFAULT_WINDOW_DAYS`), reported back as `windowDays`. Applies to lessons and amendments; the certificate counts and the export-ready list are lifetime.

### zakonczone jazdy bez wpisu

- `COMPLETED` lessons in the window with `official_entry__isnull=True`.
- **Found from the lesson side, on purpose.** This is the worst case and the easiest to miss: there is no entry, so nothing exists to appear in a list of entries. Only walking the lessons and looking for the absence finds it.
- `lessonsWithoutEntryCount` is the whole truth; `lessonsWithoutEntry` is capped at 50 rows so one very bad month cannot turn a report into a data dump.

### wpisy bez podpisow

- Entries in the window missing `instructor_signed_at` **or** `student_signed_at`, split into both counts because chasing an instructor and chasing a student are different jobs. An entry missing both appears in both counts and once in the total.
- `LEGACY_UNVERIFIED` entries are excluded: those were imported without signatures on purpose, and listing them would bury the entries somebody can still act on.

### kursy gotowe do eksportu

- Closed courses with at least one completed lesson, no `TrainingCompletionCertificate` yet, and a card the completeness validator rates `ready`: the same verdict the documentation card shows (`evaluate_enrollments_documentation`, the batched form of `evaluate_enrollment_documentation` in `services/lesson_documentation/card.py`). A locked card with a pending amendment, a missing vehicle or instructor record number, an inconsistent duration, missing kilometres or missing school registry data is therefore not counted, because it prints as a draft. Locking is not required: an entry both parties signed is already frozen.
- `distinct=True` on the lesson count is load-bearing, because the reach filter joins lessons as well. A test pins it.
- The candidates (closed, uncertified, with lessons) never leave the set, so their entries, lessons without an entry and pending amendments are read in three queries for all of them, and a test pins that the report costs the same over two closed courses and over six.

### poprawki, zaswiadczenia, obciazenie

- `LessonEntryAmendment` in the window, counted by state (pending / approved / rejected).
- `certificatesIssued` and `certificatesRefused` from `TrainingCompletionCertificate` and `TrainingCompletionCertificateRefusal`.
- **`instructorGaps` is asked for and forbidden in the same sentence by AN-015**, and that constraint is kept rather than quoted: the list travels only through this school-scoped endpoint, is never published, and counts what is missing rather than scoring anybody. A documentation gap is often the office's backlog rather than the instructor's carelessness. Lessons driven with no instructor recorded group under one row so the per-instructor numbers still add up to the total.
- A membership is identified by **its user's uuid**, because `SchoolStaffMembership` carries none of its own. This is the same convention `selectors/operations_inbox.py` already uses for `membershipUuid`.

### Delivered elsewhere, and not measurable

- **`sredni czas uzupelnienia dokumentacji`** is not recomputed here. Slice 2/8 already measures `ended_at -> locked_at` as the `LESSON_DOCUMENTATION` SLA metric, with a median, a p90 and the open cases beside it. A second average over the same interval would be a weaker answer to a question already answered better, and the panel points the reader at it.
- **`REVOKED_EXPORTS`** is not measurable. Issue and refusal are both recorded; a certificate withdrawn after issue is not. Reported in `unmeasurable` with that reason.

- **School scoping and permission:** every queryset is filtered by `school` and then by the caller's reach: lessons and entries through `visible_to` on `lesson__instructor`, amendments through the same relation, and the two certificate counts through `enrollment_reach`. The export list reads ownership the same way, through `visible_enrollments`, so a stand-in who drives somebody else's learner is counted and listed by one rule rather than two. The endpoint uses `get_school_document_membership` (`documents:view`), the gate the documents module itself carries.
- **Timezone:** the window compares `starts_at__date` / `ended_at__date` / `created_at__date` against `localdate()`, Warsaw local like the rest of this document.
- **Reference test:** `apps/backend/tests/schools/test_documentation_report.py` (including one that pins the join fan-out)
