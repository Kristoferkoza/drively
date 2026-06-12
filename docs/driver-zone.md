# Strefa kierowcy

`apps.driver_zone` stores and exposes moderated content for the dashboard `Strefa kierowcy` module.

Serializers are split by responsibility under `apps/driver_zone/serializers/`: shared option/tag helpers live in `common.py`, user-submitted educational materials and job offers in `material_submissions.py` and `job_submissions.py`, moderation actions/reports/stats in focused moderation files, moderation submission queues in the `moderation_submissions/` package, and public post/read payloads in the `posts/` package plus `post_filters.py`. Public post serializers keep field declarations, paywall/access logic, author metadata, display labels, list responses and per-user state in separate modules. Moderation submission serializers follow the same pattern for access logic, author data, display labels, tags and queue responses. The package `__init__.py` remains the public import surface for views, so new serializers should be added to the matching domain file or package instead of recreating a large catch-all module.

Post selectors are split under `apps/driver_zone/selectors/posts/`: public queryset and alert visibility helpers live in `querysets.py`, list filtering/sorting in `filters.py`, filter option building in `options.py`, saved/completed list pages in `saved.py`, per-user state lookups in `user_state.py`, moderation report queues in `reports.py`, author submission queues in `submissions.py`, range filters in `ranges.py` and shared dataclasses in `types.py`. Keep `apps.driver_zone.selectors.posts` as the public import surface for views and tests instead of importing from deep selector modules unless a new module is extending the same focused area.

Views are split under `apps/driver_zone/views/`: post listing/details/CTA redirects live in `posts.py`, saved/completed/rating material actions in `materials.py`, saved job-offer actions in `jobs.py`, user submissions in `submissions.py`, reports and report moderation in `reports.py`, moderation stats/submission queues in `moderation.py`, filter/kind options in `options.py` and shared response helpers in `helpers.py`. Keep `apps.driver_zone.views` as the public import surface for URL configuration.

Models are split under `apps/driver_zone/models/`: tags live in `tags.py`, the shared post model in `posts.py`, content reports in `reports.py`, saved/completed user relations in `saved.py` and material ratings in `ratings.py`. Keep `apps.driver_zone.models` as the public import surface so migrations, tests and application code do not import from deep model modules.

## Content model

`DriverZonePost` supports three content kinds:

- `EDUCATIONAL_MATERIAL` - extra videos, guides, checklists and learning resources from instructors or external creators.
- `LEGAL_UPDATE` - legal and regulatory updates. These are admin-only editorial posts.
- `JOB_OFFER` - job offers for drivers from transport, logistics, courier or passenger-transport companies.

Educational materials can be saved for later through `DriverZoneSavedEducationalMaterial`, marked as completed through `DriverZoneCompletedEducationalMaterial` and rated through `DriverZoneEducationalMaterialRating`; these models keep one user-specific row per material without adding per-user progress state to `DriverZonePost`. Material ratings update aggregate `rating_average` and `rating_count` fields on the shared post so lists can display rating summaries without per-row aggregation. Public detail opens increment `view_count`, and tracked external CTA redirects increment `cta_click_count`, which gives the product team basic popularity and CTA-click analytics without storing per-user event rows. Job offers also have optional `expires_at`, so published offers can disappear from public lists automatically after the recruitment window ends. Users can save published, non-expired job offers for later through `DriverZoneSavedJobOffer`, which keeps one saved row per user and job offer. Published posts can also be reported through `DriverZoneContentReport`; the post stores the number of open reports in `report_count` for moderation queues and is automatically moved back to `PENDING` after repeated user reports. Reports use `OPEN`/`RESOLVED` statuses so moderation can keep historical rows without keeping resolved posts in the active queue. Rejected submissions store a normalized `rejection_reason` plus `moderation_note`, so authors and moderators can distinguish spam, low quality, wrong category, unclear offer, rules violation, missing author data and other cases. Moderators can also return a pending submission as `CHANGES_REQUESTED`; this clears the rejection reason and uses `moderation_note` as actionable feedback for the author instead of treating the submission as a final rejection. Job offers can additionally store structured recruitment data: `employer_verification_status`, `employer_description`, `employer_website_url`, `job_contract_type`, `job_benefits`, `job_application_deadline`, `is_remote_recruitment`, `job_offer_type`, `job_requirements`, `job_responsibilities`, `job_work_mode`, `job_work_system`, `job_salary`, numeric `job_salary_min`/`job_salary_max`, `job_experience_level`, `contact_email` and `contact_phone`.

Posts also expose content freshness metadata: `content_freshness_status`, `content_freshness_note` and `content_last_reviewed_at`. This lets staff mark a published item as current, requiring review, outdated or archival without deleting historical content. Public payloads keep these entries visible, but cards and details can warn users that the content should be checked against newer sources.

Posts have a moderation status:

- `PENDING` - submitted and waiting for review.
- `CHANGES_REQUESTED` - returned to the author with a moderator note describing required fixes before publication.
- `PUBLISHED` - visible on `/api/v1/driver-zone/posts/` when `published_at` is not in the future.
- `REJECTED` - rejected by moderation.
- `ARCHIVED` - hidden without deleting historical data.

Published content is exposed through read-only list/detail endpoints, while user-submitted educational materials and job offers enter the same model with `PENDING` status. Posts can also carry optional `license_category`, `city` and normalized `DriverZoneTag` values so list pages can expose consistent filters without parsing free-form content. Legal-update search checks scope, impact level, audience summaries and editorial verification fields. Job-offer search also checks employer metadata, contract type, benefits, requirements, responsibilities, work system, experience level and salary summaries. Salary filtering uses numeric min/max values instead of parsing the visible salary summary.

## Product analytics

`DriverZonePost` stores lightweight aggregate analytics in `view_count` and `cta_click_count`. The detail endpoint increments `view_count` after confirming that the post is publicly visible. The CTA redirect endpoint increments `cta_click_count` only when the requested target URL exists and then redirects the user to that target. This keeps cards, details and moderation queues fast because they can read counters directly from the post row.

The list endpoint supports `sort=POPULAR`, which orders posts by views, CTA clicks, publication date and creation date. This is intentionally aggregate-only analytics; it does not store a per-user viewing history.

## Legal update metadata

Legal updates store editorial metadata separately from the shared post body: `legal_scope`, `legal_impact_level`, `effective_from`, audience summaries for learners, schools, instructors and professional drivers, `last_verified_at`, `checked_by_name` and `checked_by_role`. They can also be marked as active alerts with `is_legal_alert`, `legal_alert_title`, `legal_alert_summary` and optional `legal_alert_expires_at`. Expired alerts stay available as normal legal updates, but disappear from alert-only lists. Serializers expose both raw values and display labels so the frontend can render a consistent source/impact block, alert callout and the `Co to oznacza dla Ciebie?` section without parsing free text.

The list endpoint accepts the common `contentFreshnessStatus` filter, plus legal-specific `legalScope`, `legalImpactLevel` and `legalAlertOnly=true` filters. The filter-options endpoint returns `legalScopes` and `legalImpactLevels` scoped to the selected post kind. Demo legal updates now include national and local examples, impact levels, effective dates, source data, verification data, audience-specific summaries and an active alert for the dashboard/hub view.

## Material metadata and featured content

Published posts can now be filtered with `featuredOnly=true`, which is used by the frontend hub to render a dedicated `Wyróżnione przez Drively` section. The existing `is_featured` flag still controls the `Polecane` badge and featured sorting.

Educational materials store structured metadata: material type, learning category, course stage, price type, optional price/currency, purchase URL, Drively intermediation flag, commercial label, author role, author city, author school, author URL, author bio and author verification status. They also store quality metadata used by the material standard: `material_difficulty_level`, `estimated_learning_minutes`, `learning_goal`, `practice_tasks` and `recommended_after_problem`. API serializers expose display labels, duration range labels and `authorPublishedMaterialsCount` so the frontend can render material details and a public author mini-profile without extra per-card requests.

The list endpoint accepts the common `contentFreshnessStatus` filter and educational-material filters `materialType`, `learningCategory`, `courseStage`, `priceType`, `materialDifficultyLevel` and `materialDurationRange`. The `post-filters` endpoint returns matching option lists scoped to the current post kind. Educational-material submissions require material type, learning category, course stage, price type, difficulty level, estimated learning time and a clear learning goal; paid and freemium submissions must include a price.

Demo seed data now fills material metadata, paid/freemium examples, partner labels, author verification, author profile details, difficulty levels, learning-time estimates, learning goals, practice tasks and recommended-after-problem hints so the module can be demonstrated with richer public cards, details and moderation queue entries. It also includes premium/freemium comparison examples tagged with `porownywarka-materialow`, so the frontend material comparison page has varied prices, formats, author verification statuses, commercial labels, ratings and CTA counters.

## Job offer trust metadata

Job offers store employer and recruitment trust metadata separately from the free-form description: `employer_verification_status`, `employer_description`, `employer_website_url`, `job_contract_type`, `job_benefits`, `job_application_deadline` and `is_remote_recruitment`. Serializers expose raw values and display labels so the frontend can show company status, contract type, application deadline, remote recruitment information and a clear recruitment disclaimer without parsing the offer body.

The list endpoint accepts the common `contentFreshnessStatus` filter, plus job-offer filters `employerVerificationStatus` and `jobContractType`. The filter-options endpoint returns `employerVerificationStatuses` and `jobContractTypes` scoped to published job offers. User-submitted job offers default to `UNVERIFIED`; staff or seed data can mark offers as `VERIFIED_COMPANY` or `DRIVELY_PARTNER`. Application deadlines from user submissions cannot be in the past.

## API

Base path:

```text
/api/v1/driver-zone/
```

Endpoints:

- `GET posts/` - paginated list of published posts. Supports optional `kind`, `search`, `licenseCategory`, `tag`, `city`, `materialType`, `learningCategory`, `courseStage`, `priceType`, `materialDifficultyLevel`, `materialDurationRange`, `legalScope`, `legalImpactLevel`, `legalAlertOnly`, `featuredOnly`, `employerVerificationStatus`, `jobContractType`, `jobOfferType`, `jobWorkMode`, `jobExperienceLevel`, `jobSalaryRange`, `sort`, `limit` and `offset` query params. `sort=FEATURED` puts Drively-highlighted posts first in any section. `sort=HIGHEST_RATED` is available for educational materials and orders them by aggregate rating, rating count and publish date. `sort=POPULAR` orders any section by `view_count`, `cta_click_count` and publish date; unsupported sort values fall back to newest-first ordering.
- `GET posts/<uuid>/` - detail of a single published post. The endpoint uses the same visibility rules as the list, increments `view_count` and returns `404` for unpublished, future-published or expired job-offer content.
- `GET posts/<uuid>/cta-redirect/?target=<target>` - increments `cta_click_count` and redirects to a tracked external target. Supported targets are `external`, `purchase`, `source`, `employer` and `author`; when no target is provided, the backend chooses the primary CTA for the post kind. Returns `404` when the post is not public or the target URL is empty.
- `GET saved-materials/` - paginated list of the current user's saved, still-public educational materials. Unpublished materials are omitted from the response.
- `POST posts/<uuid>/saved-material/` - idempotently saves a published educational material for the current user. Returns `404` for non-material or unpublished posts.
- `DELETE posts/<uuid>/saved-material/` - removes the current user's saved educational material entry.
- `GET completed-materials/` - paginated list of the current user's completed, still-public educational materials. Unpublished materials are omitted from the response.
- `POST posts/<uuid>/completed-material/` - idempotently marks a published educational material as completed for the current user. Returns `404` for non-material or unpublished posts.
- `DELETE posts/<uuid>/completed-material/` - removes the current user's completed educational material entry.
- `POST posts/<uuid>/material-rating/` - creates or updates the current user's 1-5 rating for a published educational material and returns the refreshed post payload.
- `DELETE posts/<uuid>/material-rating/` - removes the current user's rating and returns the refreshed post payload with recalculated aggregates.
- `GET saved-job-offers/` - paginated list of the current user's saved, still-public job offers. Expired or unpublished offers are omitted from the response.
- `POST posts/<uuid>/saved-job-offer/` - idempotently saves a published job offer for the current user. Returns `404` for non-job-offer, unpublished or expired posts.
- `DELETE posts/<uuid>/saved-job-offer/` - removes the current user's saved job offer entry.
- `POST educational-material-submissions/` - authenticated user submission for educational materials. The endpoint creates `PENDING` posts only and applies the 5-minute cooldown.
- `POST job-offer-submissions/` - authenticated user submission for job offers. The endpoint creates `PENDING` posts only and applies the same cooldown.
- `GET my-submissions/` - paginated list of the current user's own non-archived material and job-offer submissions. The response includes status, rejection reason and moderation note so authors can track whether content is waiting, needs changes, has been published or was rejected.
- `POST posts/<uuid>/report/` - creates or reopens the current user's report for a published post. Reasons are `SPAM`, `SCAM`, `OUTDATED`, `FACTUAL_ERROR`, `RULES_VIOLATION` and `OTHER`. Returns whether the post was auto-hidden after crossing the report threshold.
- `GET moderation/stats/` - staff-only moderation dashboard metrics: pending submissions, open user reports, content returned for changes, recent decisions, average review time from the last 30 days, oldest pending submission, the most reported post and rejection-reason breakdown.
- `GET moderation/reports/` - staff-only paginated queue of posts with open reports. Each item includes the post summary, open report count, moderation note and latest open reports.
- `GET moderation/submissions/` - staff-only paginated queue of new `PENDING` posts without open user reports. Items include the full submission content, author data, tags and structured job-offer fields needed for review.
- `POST moderation/submissions/<uuid>/resolve/` - staff-only moderation action for a pending submission. `action=PUBLISH` publishes the post and records reviewer metadata; `action=REQUEST_CHANGES` moves it to `CHANGES_REQUESTED` and requires a moderator note; `action=REJECT` rejects it and requires `rejectionReason`. Optional notes are stored as the moderation note.
- `POST moderation/posts/<uuid>/resolve-reports/` - staff-only moderation action for a reported post. `action=RESTORE` republishes the post and resolves open reports; `action=ARCHIVE` archives the post and resolves open reports. Optional `note` is stored as the moderation/resolution note.
- `GET post-kinds/` - stable list of supported kind values and labels.
- `GET post-filters/` - available filter options for published posts. Supports optional `kind` query param and returns license categories, cities, material types, learning categories, course stages, price types, material difficulty levels, material duration ranges, legal scopes, legal impact levels, content freshness statuses, employer verification statuses, job contract types, job-offer types, work modes, experience levels, salary ranges and tags scoped to the selected section.

List responses use the shared `{ items, totalCount }` shape. Post payloads include `isSaved`, `isCompleted`, `ratingAverage`, `ratingCount`, `myRating` and `isReportedByMe` so the frontend can render save/remove, completed/progress, rating and report actions without an additional per-card request. The endpoint requires authentication because the feature lives inside the dashboard.

## Moderation and rate limits

Legal updates are expected to be created by staff/admin users only. They should include `source_label` or `source_url` when referencing external legal or regulatory information, plus scope, impact level, effective date, verification data and audience-specific summaries when the update affects a concrete user group. Important legal updates can be marked as alerts with a concise title, summary and optional expiry date so the frontend can surface them on the main dashboard and Driver Zone hub without keeping stale warnings visible forever.

Educational materials can be submitted by authenticated dashboard users through `educational-material-submissions/`. The endpoint never publishes directly: it creates `EDUCATIONAL_MATERIAL` posts with `PENDING` status, required quality metadata, optional `license_category`, city and existing tags. Staff users review these posts in `moderation/submissions/` and can publish them, request changes with a required note or reject them with a required normalized reason and optional note.

Job offers can be submitted by authenticated dashboard users through `job-offer-submissions/`. The endpoint requires company name, location, required license category, job type, contract type, requirements, responsibilities, work mode, work system, experience level and salary summary. Optional numeric salary min/max values must be provided as a pair and power salary-range filters. The endpoint also requires at least one recruitment contact method: external application link, contact e-mail or contact phone. Optional application deadlines cannot be in the past. User submissions start with `UNVERIFIED` employer status until staff or seed data marks the company differently. Published job offers with past `expires_at` are hidden from public lists and details; `publish()` fills the default 30-day expiry when a moderated job offer is published without an explicit deadline. The same staff submission queue exposes employer data, contract type, benefits, application deadline, contact data, requirements, responsibilities and salary fields so moderation does not need to inspect raw database rows.

Both public submission endpoints apply the shared publication policy before a post reaches moderation. Descriptive fields can contain at most `DRIVER_ZONE_MAX_INLINE_LINKS` inline links, structured URL fields cannot use known shortener domains, and risky phrases such as promises of guaranteed exam success, buying a licence or bypassing formal requirements are rejected immediately. The goal is to keep obvious spam, scam-like promises and opaque links out of the moderation queue while still leaving final editorial decisions to staff.

`DRIVER_ZONE_PUBLICATION_COOLDOWN_SECONDS` is set to 5 minutes. Submission services must call `validate_publication_cooldown()` before creating a new user-submitted post to prevent spam bursts.

Users can report any currently published Driver Zone post from the detail view. A user has one open report per post; sending another report updates the reason and note instead of increasing the count. If the same user reports the post again after moderation resolved their previous report, the backend reopens that row and counts it again. `DRIVER_ZONE_REPORT_AUTO_HIDE_THRESHOLD` is currently 5 open reports. When a published post reaches that threshold, the backend changes it to `PENDING`, clears reviewer metadata, stores a moderation note and removes it from public list/detail endpoints until a moderator restores or archives it.

Authors can review their own submissions through `my-submissions/`. This endpoint is intentionally scoped to `author=request.user`, excludes archived rows and exposes the normalized status, rejection reason and moderation note. It gives users enough feedback to understand whether a submission is pending, requires changes, was published or was rejected without granting access to staff-only moderation queues.

Staff users can inspect aggregate moderation workload through `moderation/stats/`. The response is calculated from existing post and report rows, so it does not require separate analytics tables and stays useful in seeded demo environments. Staff users can review new submitted content through `moderation/submissions/`. The queue intentionally excludes posts with open reports, because those are handled in the separate report queue. Publishing sets `reviewed_by`, `reviewed_at`, `published_at` and clears any stale rejection reason; requesting changes sets `CHANGES_REQUESTED`, records reviewer metadata, clears `rejection_reason` and stores actionable feedback in `moderation_note`; rejecting sets `REJECTED`, `reviewed_by`, `reviewed_at`, `rejection_reason` and `moderation_note`.

Staff users can review the active report queue through `moderation/reports/`. Restoring a post publishes it again, records the reviewer and clears `report_count`; archiving a post hides it permanently without deleting the post or report history. Both actions mark all open reports for that post as `RESOLVED` and store the resolution note on the report rows.

## Saved content

Saved educational materials are user-specific and intentionally limited to `EDUCATIONAL_MATERIAL` posts. The save endpoint uses the same public visibility rules as material details, so users cannot save pending, rejected, archived or future-published materials. The list endpoint returns only saved materials that are still public.

Completed educational materials are user-specific and intentionally limited to `EDUCATIONAL_MATERIAL` posts. Completion is independent from saving, so a user can keep a material on the saved list, mark it as completed, or do both. The completed list returns only materials that are still public.

Content reports are user-specific and intentionally limited to published posts. They are independent from saved/completed/rating state and are stored in `DriverZoneContentReport` so moderation can inspect reporter, reason, optional note, status, resolution metadata and timestamps.

Material ratings are user-specific and intentionally limited to published `EDUCATIONAL_MATERIAL` posts. A user can keep one active rating per material, update it idempotently and remove it later. Rating writes recalculate `rating_average` and `rating_count` immediately, which keeps list/detail payloads simple and avoids expensive aggregate queries in normal read paths.

Saved job offers are user-specific and intentionally limited to `JOB_OFFER` posts. The save endpoint uses the same public visibility rules as job-offer details, so users cannot save pending, rejected, archived, future-published or expired offers. The list endpoint returns only saved offers that are still public, which prevents dead recruitment links from resurfacing in the dashboard.

## Demo seed

`seed_demo_data` creates a broader set of demo posts through the `apps/common/demo_seed/driver_zone.py` orchestration module. The large static content lists are split into focused files under `apps/common/demo_seed/driver_zone_post_data/`, with educational materials further grouped in `driver_zone_post_data/educational_materials/` by course start, exam preparation and post-exam themes, while tag labels live in `apps/common/demo_seed/driver_zone_tags.py`. This keeps seed mechanics, tag definitions and content fixtures readable as the Driver Zone grows. Demo data includes published legal updates, educational materials and non-expired job offers, plus a few non-public `PENDING`, `REJECTED` and `ARCHIVED` examples for moderation screens and the author's `Moje zgłoszenia` view.

Demo posts include license categories, tags, city values, featured-post flags, legal update scope/impact metadata, active legal-alert metadata, content freshness states, freshness notes, effective and verification dates, structured educational-material metadata, paid/freemium examples, author-profile metadata, educational-material rating aggregates, saved/completed/rated material state for demo users, saved job-offer state, employer verification statuses, employer descriptions, job contract types, benefits, application deadlines, remote recruitment flags, job types, work modes, experience levels, numeric salary ranges, structured job-offer fields and non-public moderation examples so filters, legal-update cards, material cards, saved lists, completed-material lists, job-offer cards and moderation statistics can be checked immediately after seeding. The seeded educational materials also cover the thematic Driver Zone guides: exam theory/practice checklists, common exam mistakes, a last-week exam plan, formal PKK/WORD checklists, post-result guidance, first-car planning, basic car maintenance, safe first trips after the course, first professional-driver career steps, extra qualification requirements, a first-job checklist and utility-page materials for cost planning, theory study planning, pre-exam driving plans and instructor questions. License categories are stored only in `license_category`; demo tags must describe topics or formats and must not duplicate category badges such as `Kat. B`. The seed removes legacy category-like tag slugs (`kat-a`, `kat-b`, `kat-c`, `kat-c-e`, `kat-d`) to avoid duplicate category labels in the UI.

Driver Zone API tests are grouped by responsibility under `tests/driver_zone/`: post read behavior, material submissions and job submissions have separate files. Moderation coverage is split into content-report handling, submission queue decisions and moderation statistics. Filter coverage is split into job-offer filters, legal-update filters, material filters, content freshness and sorting tests, so each list behavior can grow independently. User actions are split further into saved educational materials, completed educational materials, material ratings and saved job offers. Shared factories stay in `tests/driver_zone/helpers.py` so new tests can reuse setup without returning to one large catch-all file.

## Payments integration

Paid or freemium educational materials that are intermediated by Drively can now be purchased through the central `apps.payments` checkout. Public post serializers expose `requiresPayment`, `hasAccess` and `paymentSourceType` so the frontend can decide whether to show the checkout action, an unlocked state or an external purchase link. A successful central checkout grants `driver_zone.material.<post_uuid>`; an active `premium.full_access` entitlement also unlocks Drively-intermediated premium materials.
