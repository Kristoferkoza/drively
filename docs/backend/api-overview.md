# API overview

The backend exposes REST APIs under `/api/v1/`. The OpenAPI schema is available from `/api/schema/` and Swagger UI from `/api/docs/`.

## Authentication and profile

Base path:

```text
/api/v1/auth/
```

Important endpoints:

- `POST register/` - creates a user and sends an email verification message.
- `POST token/` - logs in with email and password.
- `POST token/refresh/` - refreshes an access token.
- `POST logout/` - blacklists a refresh token.
- `GET oauth/{provider}/login/` - starts Google or Facebook OAuth login by setting a signed state cookie and redirecting to the provider.
- `GET oauth/{provider}/callback/` - handles the provider authorization code, creates a one-time frontend exchange token and redirects either to social login callback or social onboarding.
- `POST oauth/session/` - exchanges a one-time social login token for Drively JWT tokens.
- `POST oauth/onboarding/preview/` - returns provider-supplied locked fields for the extra registration form.
- `POST oauth/onboarding/complete/` - completes social registration, creates the verified user and linked social account, and returns JWT tokens.
- `GET/PATCH me/` - reads or updates current user profile fields. The response includes `mediaLimits.avatar`, so the frontend can show whether another profile-photo upload is currently available.
- `POST/DELETE me/avatar/` - uploads or removes the current user avatar. Upload accepts multipart `image`, normalizes it to a 512x512 WebP and is limited to one change per 12 hours. Throttled responses use a user-facing `detail`, a `Retry-After` header and a structured `mediaLimit` object with `available`, `retryAfterSeconds` and `availableAt`.
- `GET account/` and `DELETE account/` - account overview and account deactivation.
- `GET profile/security/` - recent login history.
- `GET/PATCH preferences/` - notification and UI preferences.
- `GET notifications/` - paginated platform notification inbox.
- `POST notifications/{notification_uuid}/read/` - marks one notification as read.
- `POST notifications/read-all/` - marks all current user notifications as read.
- `POST password/change/`, `POST password/reset/request/`, `POST password/reset/confirm/` - password flows.
- `POST email/verification/request/`, `POST email/verification/confirm/` - email verification flows.

See [Notifications](notifications.md) for inbox response shape and the delivery-channel model.
Authentication, profile, password, email verification and notification views are split by responsibility under `apps/users/api/`.

## Dashboard

Base path:

```text
/api/v1/dashboard/
```

Important endpoint:

- `GET nav/` - returns the current dashboard navigation state, including staff school memberships, enrollment presence, unread notification count, and whether the learning section should be hidden.

## Licensing

Base path:

```text
/api/v1/licensing/
```

Important endpoints:

- `GET categories/` - returns available license categories.
- `GET categories/{code}/eligibility/` - returns eligibility information for a license category.

## Public school and course discovery

Base path:

```text
/api/v1/schools/
```

School URL declarations are split by entry point under `apps/schools/urls/`: `public.py` for discovery and enrollment, `student.py` for authenticated student course routes, `panel.py` for school administration and `work.py` for operational staff routes such as availability, lessons, documents and exams.

Public endpoints:

- School settings media endpoints under `memberships/{school_uuid}/settings/cover-image/` and `memberships/{school_uuid}/settings/logo/` manage cropped school cover images and logos for staff with `canEditSchoolSettings`; settings responses include per-user `mediaLimits` for those controls.
- `GET search/` - paginated public school search.
- `GET public/{school_uuid}/` - public school details.
- `GET course-offers/{course_uuid}/` - public course offer details.
- `POST course-offers/{course_uuid}/enroll/` - creates a course enrollment for the authenticated user after a provider-neutral payment flow.

See [Public school search](public-school-search.md) for search filters and pagination semantics.

## Student course area

Base path:

```text
/api/v1/schools/
```

Student endpoints:

- `GET my-courses/` - current user's course enrollments.
- `GET my-courses/{course_uuid}/` - course enrollment details.
- `GET my-courses/{course_uuid}/readiness/` - course readiness summary.
- `POST my-courses/{course_uuid}/review/` - creates the current student's public review for a reviewable course.
- `GET/POST my-courses/{course_uuid}/exams/` - student-side course exams.
- `GET/PATCH/DELETE my-courses/{course_uuid}/exams/{exam_uuid}/` - student-side course exam detail.
- `GET my-lessons/upcoming/` - upcoming lessons for the current user.

## School work panel

Most school work-panel endpoints are scoped by a staff membership school UUID:

```text
/api/v1/schools/memberships/{school_uuid}/...
```

Main areas:

- `dashboard/` - school dashboard payload.
- `availability/` - school and instructor availability.
- `settings/` - school profile, organization and preference settings.
- `reviews/` - school reviews, filters and pagination.
- `announcements/` - school announcements.
- `course-offers/` - course offer management.
- `services/` - school service catalog management.
- `students/` - student and readiness management.
- `lessons/` - paginated lesson planning, cancellation and completion.
- `finances/` and `finances/export/` - paginated payment overview and CSV export.
- `documents/` - course document tracking, uploads and verification.
- `exams/` - course exam tracking.
- `vehicles/` - fleet management.
- `staff/` and `join-requests/` - staff and join-request management.

Permission checks should use helpers from `apps/schools/permissions.py`, not direct ad hoc reads of membership permission dictionaries.

See [School settings](school-settings.md) for the settings payload and permission rules. See [School services](school-services.md) for the service catalog. See [School reviews](reviews.md) for student review creation, review list filters and visibility rules. See [School lessons](school-lessons.md) for the paginated lesson list response and scheduling mutations.

## Strefa kierowcy

Base path:

```text
/api/v1/driver-zone/
```

Important endpoints:

- `GET posts/` - paginated list of published driver-zone posts with optional `kind`, `search`, `licenseCategory`, `tag`, `city`, `jobOfferType` and `jobWorkMode` filtering. Job-offer payloads can include structured job type, requirements, responsibilities, work mode/system, salary and recruitment contact fields.
- `GET posts/<uuid>/` - detail of a single published post. Pending, archived, rejected or future-published posts return `404`.
- `GET post-kinds/` - supported content kinds and labels.
- `GET post-filters/` - available license category, city, job-offer type, work-mode and tag filters, optionally scoped by `kind`.
- `POST educational-material-submissions/` and `POST job-offer-submissions/` - authenticated moderated submissions. Job offers require a job type, structured recruitment details and at least one contact method.

See [Strefa kierowcy](driver-zone.md) for moderation statuses, publication rules and demo seed behavior.

## Theory

Base path:

```text
/api/v1/theory/
```

Important endpoints:

- `GET summary/` - theory dashboard summary.
- `GET categories/` - theory categories.
- `GET categories/{category_id}/questions/` and answer endpoint - category practice.
- `GET quick-review/` and answer endpoint - quick review flow.
- `GET mistakes/` and answer endpoint - mistakes flow.
- `GET questions/` - raw question list.
- `POST exam-sessions/`, `GET exam-sessions/{session_id}/`, answer and finish endpoints - trial exam session.
- `GET exam-attempts/` - trial exam attempt history.

## Pagination rules

List endpoints in the school work panel should return `items` and `totalCount`. `totalCount` is counted after filters and before pagination. Query params should use non-negative `limit` and `offset`. Use the shared helpers from `apps.common.pagination`: `get_limit_query_param()` caps page size at 100 by default, while `get_offset_query_param()` normalizes invalid or negative offsets to `0`.

## API maintenance rules

- Keep request and response payloads camelCase at API boundaries.
- Convert camelCase payload fields to snake_case model fields in serializers or explicit service code.
- Keep view classes thin: views orchestrate HTTP, serializers, selectors and services.
- Avoid broad API barrel imports; each URL and view module should import concrete API classes, models, serializers, selectors and services it actually uses.
- Put filtering and read-only query construction in selectors.
- Put cross-model mutations and notification side effects in services.
- Update the relevant domain document when endpoint behavior changes.
