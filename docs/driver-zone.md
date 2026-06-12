# Strefa kierowcy

`/strefa-kierowcy` is the authenticated dashboard hub for content that does not belong to a single driving school course, but still helps learners and new drivers.

The sidebar label is `Strefa kierowcy`. The previous community placeholder was removed because the module is not a forum or social feed yet.

## Content areas

The module is intentionally organized as one sidebar entry with separate internal areas:

- `/strefa-kierowcy` - hub page with cards that lead to the available areas, important legal alerts and a `Wyróżnione przez Drively` section.
- `/strefa-kierowcy/materialy` - educational materials, videos, guides and extra learning resources from instructors or external creators.
- `/strefa-kierowcy/materialy/[postUuid]` - details of a single educational material.
- `/strefa-kierowcy/materialy/zapisane` - authenticated list of the current user's saved educational materials.
- `/strefa-kierowcy/materialy/przerobione` - authenticated list of the current user's completed educational materials.
- `/strefa-kierowcy/materialy/zglos` - authenticated submission form for educational materials.
- `/strefa-kierowcy/aktualnosci` - legal and regulatory updates published by the Drively administration.
- `/strefa-kierowcy/aktualnosci/[postUuid]` - details of a single legal update.
- `/strefa-kierowcy/praca` - job offers from transport, logistics and courier companies.
- `/strefa-kierowcy/praca/zapisane` - authenticated list of the current user's saved job offers.
- `/strefa-kierowcy/praca/zglos` - authenticated submission form for job offers.
- `/strefa-kierowcy/praca/[postUuid]` - details of a single job offer.
- `/strefa-kierowcy/moje-zgloszenia` - authenticated list of the current user's own submissions with moderation status, rejection reason and moderator note.
- `/strefa-kierowcy/egzamin` - thematic exam guide that groups exam checklists, theory/practical materials, common mistakes, last-week preparation and learner-relevant legal updates.
- `/strefa-kierowcy/kariera-kierowcy` - thematic career guide for new and future professional drivers, including path comparison, extra qualification cards, career materials and entry-level job offers.
- `/strefa-kierowcy/formalnosci` - thematic formalities guide with PKK/WORD steps, formal checklists, post-result guidance and a short glossary.
- `/strefa-kierowcy/po-zdaniu` - thematic fresh-driver guide with document pickup, first-car, maintenance, safe-driving materials and a short fresh-driver glossary.
- `/strefa-kierowcy/narzedzia` - utility page with client-side cost calculators, an interactive learner checklist, readiness simulation, theory study planner, a pre-exam driving-plan helper and instructor-question generator.
- `/strefa-kierowcy/moderacja/oczekujace` - staff-only queue of new materials and job offers waiting for publication or rejection, with moderation statistics at the top.
- `/strefa-kierowcy/moderacja/zgloszenia` - staff-only queue of posts with open content reports, with the same moderation statistics at the top.

The hub should stay focused on choosing an area. Do not mix all posts into one default feed on `/strefa-kierowcy`; posts should be listed on the dedicated subpages so the user's intent stays clear.

The hub also renders thematic guide cards from `DRIVER_ZONE_TOPICS`. These cards intentionally point to curated pages that reuse the existing post API instead of introducing new post kinds. `DriverZoneTopicGrid` and `DriverZoneTopicCard` keep the topic-card UI separate from the main section cards. The exam guide filters existing educational materials by `courseStage=BEFORE_STATE_EXAM`, exam-related learning categories and checklist material type. Its route page stays thin and composes the summary, shortcut grid, common-mistake cards, materials sections, legal-update section and learner-facing notice from `egzamin/components/*`. The formalities guide filters legal updates and checklists with formal tags such as `formalnosci`, `pkk`, `zapis-na-egzamin` and `po-egzaminie`, includes a static glossary for the most common course/formal terms, and composes its summary, shortcut grid, content sections, glossary and usage notice from `formalnosci/components/*`. The fresh-driver guide filters `courseStage=AFTER_PASSED_EXAM` materials and topic tags such as `pierwszy-samochod`, `eksploatacja` and `bezpieczna-jazda`, includes a static glossary for first-car and insurance terms, and composes its summary, shortcut grid, post-exam legal updates, material sections, glossary and next-step notice from `po-zdaniu/components/*`. The career guide filters career-tagged materials and job offers by existing work-mode/experience filters; its route page stays thin and composes the summary cards, path grid, comparison table, qualification cards and offer sections from `kariera-kierowcy/components/*`. The tools page is intentionally client-side and stateless for now: it provides quick calculators, local checklist progress and generators without adding backend persistence until user preferences/progress are designed. Its UI is split into focused components under `components/driver-zone-tools/` so cost calculators, readiness scoring, the theory study planner and practice-plan helpers can evolve independently without growing one large client component. Guide pages share `DriverZoneGuideCard` and `DriverZoneMetricCard` so shortcut and metric cards stay consistent across thematic views.

List pages use the shared `EntitySearchFilters` + `FiltersSheet` pattern from other dashboard views: the page shows search, one or two high-signal filters for the current section and sorting inline, while secondary filters live in the right-side sheet with an active-filter counter and a sheet-only clear action. `DriverZoneFilters` keeps URL state and clear/reset rules in the shell, while `components/filters/*` owns reusable select rendering, inline filters and sheet filters for every post kind. Each list subpage reads backend data from `/api/v1/driver-zone/posts/` through the list/post API module under `lib/api/posts.ts` and passes the matching `kind` query parameter together with URL filters. Supported list filters are `szukaj` -> backend `search`, `kategoria` -> backend `licenseCategory`, `aktualnoscTresci` -> backend `contentFreshnessStatus`, `tag`, `miasto` -> backend `city`, `sortowanie` -> backend `sort`, educational-material-only `typMaterialu` -> backend `materialType`, `tematNauki` -> backend `learningCategory`, `etapKursu` -> backend `courseStage`, `typCeny` -> backend `priceType`, `poziomMaterialu` -> backend `materialDifficultyLevel`, `czasMaterialu` -> backend `materialDurationRange`, legal-update-only `zakres` -> backend `legalScope`, `poziomWplywu` -> backend `legalImpactLevel`, `alerty` -> backend `legalAlertOnly`, plus job-offer-only `statusFirmy` -> backend `employerVerificationStatus`, `typUmowy` -> backend `jobContractType`, `typPracy` -> backend `jobOfferType`, `trybPracy` -> backend `jobWorkMode`, `doswiadczenie` -> backend `jobExperienceLevel` and `wynagrodzenie` -> backend `jobSalaryRange`. Every section exposes `Polecane`, which sends `sort=FEATURED` and puts Drively-highlighted posts first. Educational materials additionally expose `Najwyżej oceniane`, which sends `sort=HIGHEST_RATED`; the default for every section is newest-first sorting. Filter option lists come from `/api/v1/driver-zone/post-filters/` through `driverZoneApiPaths.postFilters`, scoped to the current `kind`. Saved educational materials read `/api/v1/driver-zone/saved-materials/` through `driverZoneApiPaths.savedMaterials`; save/remove actions use `/api/v1/driver-zone/posts/{postUuid}/saved-material/` through `driverZoneApiPaths.savedMaterial` and revalidate the list, details, saved-material and completed-material routes. Completed educational materials read `/api/v1/driver-zone/completed-materials/` through `driverZoneApiPaths.completedMaterials`; complete/remove actions use `/api/v1/driver-zone/posts/{postUuid}/completed-material/` through `driverZoneApiPaths.completedMaterial` and share the same material progress revalidation paths. Educational-material ratings use `/api/v1/driver-zone/posts/{postUuid}/material-rating/` through `driverZoneApiPaths.materialRating`; the detail view renders `MaterialRatingControl`, while cards and details use `ratingAverage`, `ratingCount` and `myRating` from the post payload. Saved job offers read `/api/v1/driver-zone/saved-job-offers/` through `driverZoneApiPaths.savedJobOffers`; save/remove actions use `/api/v1/driver-zone/posts/{postUuid}/saved-job-offer/` through `driverZoneApiPaths.savedJobOffer` and revalidate the list, details and saved-offer routes. Details pages read `/api/v1/driver-zone/posts/{postUuid}/` through `driverZoneApiPaths.postDetail` and verify that the returned post kind matches the current route before rendering. Details/cards use `isFeatured` to render the `Polecane` badge. They also use `contentFreshnessStatus`, `contentFreshnessStatusLabel`, `contentFreshnessNote` and `contentLastReviewedAt` to show a freshness badge and warning callout when a post is outdated, archival or waiting for editorial re-verification. Legal-update cards/details use `isLegalAlert`, `legalAlertTitle`, `legalAlertSummary` and `legalAlertExpiresAt` to render alert badges and callouts. Detail pages also use `isReportedByMe` and `/api/v1/driver-zone/posts/{postUuid}/report/` through `driverZoneApiPaths.contentReport` to render the report-content dialog and avoid repeated report prompts after the current user has already reported a post. The user's own submissions read `/api/v1/driver-zone/my-submissions/` through `driverZoneApiPaths.mySubmissions`; `/strefa-kierowcy/moje-zgloszenia` uses this payload to show pending, published and rejected items together with `rejectionReasonLabel` and `moderationNote`. Staff moderation statistics read `/api/v1/driver-zone/moderation/stats/` through `driverZoneApiPaths.moderationStats` and are rendered above both staff queues. Staff submission moderation reads `/api/v1/driver-zone/moderation/submissions/` through `driverZoneApiPaths.moderationSubmissions`; publish/reject actions use `/api/v1/driver-zone/moderation/submissions/{postUuid}/resolve/` through `driverZoneApiPaths.moderationResolveSubmission`. Staff report moderation reads `/api/v1/driver-zone/moderation/reports/` through `driverZoneApiPaths.moderationReports`; restore/archive actions use `/api/v1/driver-zone/moderation/posts/{postUuid}/resolve-reports/` through `driverZoneApiPaths.moderationResolveReports`. Educational-material and job-offer details/cards use `isSaved`, and educational-material cards/details additionally use `isCompleted`, `ratingAverage`, `ratingCount` and `myRating`, to render user-specific actions and rating summaries without additional per-card requests. Job-offer details and cards display `expiresAt` when the backend returns an expiration date. They also render structured job-offer fields from the shared post payload: `employerVerificationStatusLabel`, `employerDescription`, `employerWebsiteUrl`, `jobContractTypeLabel`, `jobBenefits`, `jobApplicationDeadline`, `isRemoteRecruitment`, `jobOfferTypeLabel`, `jobRequirements`, `jobResponsibilities`, `jobWorkModeLabel`, `jobWorkSystem`, `jobSalary`, `jobSalaryMin`, `jobSalaryMax`, `jobExperienceLevelLabel`, `contactEmail` and `contactPhone`. The backend still owns the moderation, expiration and published-content filtering rules, including hiding expired or unpublished offers from the saved list.

## Implemented legal update metadata

Legal update cards and details now render structured editorial metadata from the backend: `legalScope`, `legalScopeLabel`, `legalImpactLevel`, `legalImpactLevelLabel`, `effectiveFrom`, audience summaries, `lastVerifiedAt`, `checkedByName`, `checkedByRole`, `sourceLabel`, `sourceUrl`, `publishedAt` and `updatedAt`. Important legal updates can also render alert metadata: `isLegalAlert`, `legalAlertTitle`, `legalAlertSummary` and `legalAlertExpiresAt`. The detail page shows a standard editorial block, a dedicated alert callout when needed, a `Co to oznacza dla Ciebie?` section for affected audiences and a short informational disclaimer for legal content.

The legal update list exposes `Zakres`, `Poziom wpływu` and `Alerty` filters. These map to `legalScope`, `legalImpactLevel` and `legalAlertOnly` and use filter options from the backend where relevant. The main dashboard and Driver Zone hub fetch `legalAlertOnly=true` to surface active alerts without mixing them into unrelated content sections.

## Implemented material metadata

The hub now includes a dedicated `Wyróżnione przez Drively` section fetched with `featuredOnly=true` and `sort=FEATURED`. Cards and details still show the existing `Polecane` badge, but the hub can now expose highlighted content without mixing it with the normal category cards.

Educational materials use structured metadata from the backend: `materialType`, `learningCategory`, `courseStage`, `priceType`, `priceAmount`, `priceCurrency`, `purchaseUrl`, `isDrivelyIntermediated`, `commercialLabel`, `authorRole`, `authorCity`, `authorSchoolName`, `authorUrl`, `authorBio`, `authorVerificationStatus`, `authorPublishedMaterialsCount`, `materialDifficultyLevel`, `materialDifficultyLevelLabel`, `estimatedLearningMinutes`, `materialDurationRangeLabel`, `learningGoal`, `practiceTasks` and `recommendedAfterProblem`. List filters map URL params `typMaterialu`, `tematNauki`, `etapKursu`, `typCeny`, `poziomMaterialu` and `czasMaterialu` to backend filters `materialType`, `learningCategory`, `courseStage`, `priceType`, `materialDifficultyLevel` and `materialDurationRange`.

The educational-material submission form sends the same metadata and validates that paid or freemium materials include a price. It also requires difficulty level, estimated learning time and a learning goal, with optional practice tasks and a `Polecaj po problemie` hint. The form now starts with a publication-rules card explaining that materials go through moderation, should use full URLs, can contain at most three inline links in descriptions and cannot promise exam success or bypass legal requirements. Client-side validation mirrors these rules before the server-side publication policy makes the final decision. Public cards/details display material type, learning topic, course stage, price/access summary, difficulty, duration, learning effect, practice tasks, commercial labels, author verification and author profile details. The staff submission queue shows the new metadata so moderators can verify paid, partner, author-profile and quality-standard information before publication.

## Implemented job offer trust metadata

Job offers now render employer and recruitment trust metadata from the backend: `employerVerificationStatus`, `employerVerificationStatusLabel`, `employerDescription`, `employerWebsiteUrl`, `jobContractType`, `jobContractTypeLabel`, `jobBenefits`, `jobApplicationDeadline` and `isRemoteRecruitment`. Cards and details show company status, contract type, application deadline and remote recruitment information. Details also render an employer block, benefits and a short disclaimer explaining that Drively publishes the offer but is not a party to the recruitment or employment agreement.

The job-offer list exposes `Status firmy` and `Typ umowy` filters. These map to `employerVerificationStatus` and `jobContractType` and use backend filter options, so the UI shows only values available for published job offers. The job-offer submission form sends the same metadata, requires a contract type and lets the author add employer description, website, benefits, application deadline and remote-recruitment information. It also displays the publication-rules card for job offers and validates that descriptions do not exceed the inline-link limit, recruitment links do not use URL shorteners and offer text does not promise illegal document handling or bypassing required permissions.

## Implemented product analytics

Public post payloads now include `viewCount` and `ctaClickCount`. Opening a detail page increments the view counter on the backend, and external CTA links on details go through the tracked backend redirect for `external`, `purchase`, `source`, `employer` and `author` targets. Public cards show view counts only; detailed interaction counters stay out of user-facing copy and should be reserved for staff-facing moderation or analytics surfaces.

The list filter exposes `Najpopularniejsze`, mapped to `sort=POPULAR`. This works for every Driver Zone section and orders content by views, CTA clicks and publication date. It complements the existing `Najnowsze`, `Polecane` and material-only `Najwyżej oceniane` options.

## Moderation rules

Legal updates are admin-only content. They should include a source label or source URL whenever the update references external legal information.

Educational materials can be submitted by authenticated dashboard users from `/strefa-kierowcy/materialy/zglos`. The form sends data to `/api/v1/driver-zone/educational-material-submissions/`; submitted posts enter the `PENDING` state and only become visible after staff publishes them from `/strefa-kierowcy/moderacja/oczekujace`.

Job offers can be submitted by authenticated dashboard users from `/strefa-kierowcy/praca/zglos`. The form sends data to `/api/v1/driver-zone/job-offer-submissions/`; submitted offers enter the `PENDING` state and only become visible after staff publishes them from `/strefa-kierowcy/moderacja/oczekujace`. The form keeps employer description, employer website, job type, contract type, requirements, responsibilities, benefits, application deadline, remote-recruitment flag, work mode, work system, salary summary, optional numeric salary range, required experience level and recruitment contact as separate fields, and requires at least one contact method: link, e-mail or phone.

User submissions enforce the backend cooldown from `DRIVER_ZONE_PUBLICATION_COOLDOWN_SECONDS`, currently 5 minutes between consecutive submissions from the same author. This keeps the module from becoming a spam feed before fuller moderation tooling exists. Authors can open `/strefa-kierowcy/moje-zgloszenia` from the hub or section headers to see whether their submissions are still waiting, require changes, have been published or were rejected with a normalized reason and moderator note. Submissions returned as `Wymaga poprawek` show the moderator note as concrete feedback for preparing a corrected version.

Every post detail view includes a `Zgłoś treść` action. The client sends a report reason and optional note to the backend. If the backend says the post was auto-hidden after crossing the report threshold, the success toast explains that the entry went back to moderation; otherwise it confirms that moderators will review the content. A post already reported by the current user shows a disabled `Zgłoszono` button.

Staff users can open `/strefa-kierowcy/moderacja/oczekujace` to review new submitted materials and job offers. The page starts with `DriverZoneModerationStats`, which shows pending submissions, content returned for changes, open user reports, recent decisions, oldest pending item, average decision time and rejection reasons from the backend stats endpoint. The queue shows the full content, author data, tags, content freshness status, employer metadata, contract type, benefits, application deadline, contact fields and structured job-offer details. Each card has `Opublikuj wpis`, `Poproś o poprawki` and `Odrzuć zgłoszenie` server-action forms. Requesting changes requires a moderator note for the author; rejection requires a normalized reason and supports an optional moderator note.

Staff users can open `/strefa-kierowcy/moderacja/zgloszenia` to review posts with open reports. The queue shows the post summary, current moderation status, open report count, moderation note and latest reports. Each item has two server-action forms: `Przywróć publikację` resolves open reports and republishes the post, while `Zarchiwizuj wpis` resolves open reports and hides the post as archived. Both forms accept a moderator note.

## Frontend structure

Route-local code lives under:

```text
src/app/(dashboard)/strefa-kierowcy/
  components/
  lib/
  materialy/
  aktualnosci/
  praca/
  egzamin/
  formalnosci/
  po-zdaniu/
  kariera-kierowcy/
  moje-zgloszenia/
  moderacja/
```

- `page.tsx` renders the hub cards and fetches active legal alerts plus the highlighted posts section.
- `materialy/page.tsx`, `aktualnosci/page.tsx` and `praca/page.tsx` render the category lists through `DriverZoneKindPage`. The list-page shell now delegates header actions and URL-to-API query mapping to `components/list-page/*`, so new list actions or filter params should be added there instead of growing the page shell.
- `egzamin/page.tsx`, `formalnosci/page.tsx`, `po-zdaniu/page.tsx` and `kariera-kierowcy/page.tsx` render thematic guide pages that reuse the public post API and link back to filtered category lists instead of introducing new post kinds. Static guide data and section rendering live in their route-local `components/*` directories, so page files only coordinate fetching and page composition.
- `narzedzia/page.tsx` renders local calculators, checklist tools and quick generators for learners.
- `narzedzia/porownywarka-materialow/page.tsx` compares paid and freemium educational materials by price, type, author, rating, learning time and commercial labels while still linking to the normal material details.
- `materialy/zapisane/page.tsx` renders the current user's saved educational materials through the same card and pagination components as the public material list.
- `materialy/przerobione/page.tsx` renders the current user's completed educational materials through the same card and pagination components as the public material list.
- `praca/zapisane/page.tsx` renders the current user's saved job offers through the same card and pagination components as the public job-offer list.
- `moje-zgloszenia/page.tsx` renders the current user's own submissions and their moderation status.
- `moderacja/oczekujace/page.tsx` renders the staff-only moderation stats and queue for new submitted content.
- `moderacja/zgloszenia/page.tsx` renders the staff-only moderation stats and queue for open content reports.
- `materialy/zglos/page.tsx` renders the educational material submission form and fetches license category/tag options for the form.
- `praca/zglos/page.tsx` renders the job-offer submission form and fetches license category/tag options for the form.
- `materialy/[postUuid]/page.tsx`, `aktualnosci/[postUuid]/page.tsx` and `praca/[postUuid]/page.tsx` render post details through `DriverZonePostDetailsPage`.
- `lib/schemas.ts` is now a barrel for focused schemas under `lib/schemas/*`: enums, shared filter options, public post payloads, submission forms, moderation payloads and submission validation helpers. Keep new Driver Zone contracts in the matching file instead of growing the barrel.
- `lib/api.ts` is now a server-only barrel for focused API modules under `lib/api/*`: list/post reads, user interactions, submissions, moderation and shared query-param builders. Keep new endpoints in the matching API module instead of growing the barrel.
- `lib/actions.ts` is now a server-action barrel with explicit exports from focused modules under `lib/actions/*`: submissions, material interactions, saved job offers, content reports and moderation decisions. Keep parsing and revalidation helpers in the action submodules instead of growing the barrel.
- `lib/searchParams.ts` parses paginated list filters from URL state.
- `lib/utils.ts` owns labels, icons, badge variants, route hrefs and section definitions.
- `DriverZoneHubGrid`, `DriverZoneHubCard`, `DriverZoneTopicGrid`, `DriverZoneTopicCard`, `DriverZoneLegalAlertsSection` and `DriverZoneFeaturedSection` own the hub layout.
- `DriverZoneGuideCard` and `DriverZoneMetricCard` own reusable shortcut/metric cards for thematic guide pages.
- `DriverZoneMaterialComparison` owns the material-comparison shell and composes smaller `components/material-comparison/*` sections for the empty state, summary cards, mobile cards, desktop table and formatting helpers. Keep new comparison rows or actions in those section files instead of growing the shell again.
- `DriverZoneKindPage` owns the shared category-list shell and composes `components/list-page/*` helpers for responsive header actions, active-filter detection and backend query parameters. `DriverZoneFilters` owns URL-synchronized filters for list pages and composes smaller `components/filters/*` sections for inline controls, sheet controls, filter query-state parsers and active-filter counting.
- `DriverZoneSection` owns the category list shell. `DriverZonePostCard` composes the card from smaller `components/post-card/*` sections for status badges, taxonomy tags, metadata rows and responsive card actions.
- `DriverZonePagination` wraps shared URL pagination for driver-zone lists.
- `DriverZonePostDetailsPage` owns route-level fetching and kind guards; `DriverZonePostDetails` composes the detail card from smaller `components/post-details/*` sections. Badges, meta rows, freshness notice, structured educational-material/job-offer/legal sections and tracked external action links should stay in those section components instead of being added back into the page-level card.
- `EducationalMaterialSubmissionForm` and `JobOfferSubmissionForm` own the client-side submission shells and compose focused `components/submission-forms/*` sections for description, classification/work conditions, access/contact data and shared submit/cancel actions. The shells still delegate persistence to `lib/actions.ts` and keep reset defaults in the shared submission-form defaults file.
- `SavedMaterialButton` owns the save/remove form for educational materials and is rendered from material cards and details.
- `CompletedMaterialButton` owns the completed/remove form for educational materials and is rendered from material cards and details.
- `MaterialRatingControl` owns the 1-5 rating form for educational-material details.
- `DriverZoneContentReportDialog` owns the report-content dialog shown on post details and delegates persistence to `reportDriverZoneContent`.
- `DriverZoneMySubmissions` owns the author's submission-status shell for `/strefa-kierowcy/moje-zgloszenia` and composes smaller `components/my-submissions/*` cards, badges, status notices, feedback notices and summary helpers.
- `DriverZoneModerationStats` owns the staff moderation dashboard shell shared by both moderation pages and composes focused `components/moderation-stats/*` cards for primary counters, recent decisions, pending-kind breakdowns, attention signals and rejection reasons.
- `DriverZoneSubmissionModerationQueue` owns the staff queue shell for pending submissions and composes smaller `components/submission-moderation/*` sections for badges, metadata, link actions, long text blocks and publish/request-changes/reject forms. Moderation decisions still delegate to `resolveDriverZoneSubmission`.
- `DriverZoneModerationQueue` owns the staff open-report queue shell and composes smaller `components/report-moderation/*` cards, badges, report lists and restore/archive forms. Decisions still delegate to `resolveDriverZoneReports`.
- `SavedJobOfferButton` owns the save/remove form for job offers and is rendered from job-offer cards and details.

Future submission forms should use normal server actions, shared form-field adapters and backend field-error mapping instead of adding client-only mock state.

The remaining product backlog is tracked in [`driver-zone-backlog.md`](driver-zone-backlog.md). Update it in the same patch that completes or starts a Driver Zone backlog item.

## Payments integration

Paid or freemium materials that are sold through Drively now use the central payments frontend. Post schemas expose `requiresPayment`, `hasAccess` and `paymentSourceType`. `DriverZoneMaterialCheckoutButton` calls `POST /api/payments/checkout-sessions` for platform purchases, while external `purchaseUrl` buttons remain only for materials that are not handled by Drively checkout. The comparison page and material details both use the same purchase boundary.
