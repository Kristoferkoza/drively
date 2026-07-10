# School settings

School settings are managed from the school work panel and are scoped to an active staff membership.

Base path:

```text
/api/v1/schools/memberships/{school_uuid}/settings/
```

## Permissions

- `GET` requires `canViewSchoolSettings` or `canEditSchoolSettings`.
- `PATCH` requires `canEditSchoolSettings`.
- School cover-image and logo upload/delete endpoints require `canEditSchoolSettings`.

The permission check is intentionally separate from other school modules so that staff members can view basic organization data without receiving access to pricing, staff, finances, or other operational areas.

## Response shape

The endpoint returns one settings payload split into three sections:

```json
{
  "data": {
    "uuid": "...",
    "name": "AUTOWERA",
    "description": "...",
    "city": "Warszawa",
    "street": "ul. Przykładowa 1",
    "postalCode": "01-211",
    "latitude": 52.228482,
    "longitude": 20.970629,
    "phone": "+48 500 100 300",
    "email": "kontakt@szkola.example",
    "website": "https://autowera.example/",
    "imageUrl": "https://example.com/school-cover.webp",
    "logoUrl": "https://example.com/school-logo.webp",
    "openingHours": "Biuro: Pon-Pt 8:00-18:00\nInfolinia: Pon-Pt 8:00-20:00"
  },
  "organization": {
    "joinCode": "ABC1234567",
    "registryNumber": "12345",
    "registryAuthority": "Prezydent miasta",
    "isRegistryVerified": false,
    "registryVerifiedAt": null,
    "activeStaffCount": 3,
    "activeVehiclesCount": 7,
    "activeCourseOffersCount": 3,
    "activeStudentsCount": 12
  },
  "preferences": {
    "isActive": true
  }
}
```

## Updates

`PATCH` accepts a partial nested payload. Missing sections and fields are left unchanged. Precise coordinates are optional, but `data.latitude` and `data.longitude` must be saved together. Setting both to `null` removes the public map link and excludes the school from distance-based search results.

Example:

```json
{
  "data": {
    "name": "AUTOWERA Plus",
    "city": "Warszawa",
    "latitude": 52.2297,
    "longitude": 21.0132
  },
  "organization": {
    "registryNumber": "12345",
    "registryAuthority": "Prezydent miasta"
  },
  "preferences": {
    "isActive": true
  }
}
```

Editable fields:

- `data.name`
- `data.description`
- `data.city`
- `data.street`
- `data.postalCode`
- `data.latitude`
- `data.longitude`
- `data.phone`
- `data.email`
- `data.website`
- `data.openingHours`
- `organization.registryNumber`
- `organization.registryAuthority`
- `preferences.isActive`

Read-only fields:

- `data.uuid`
- `data.imageUrl`
- `data.logoUrl`
- `data.mediaLimits.coverImage`
- `data.mediaLimits.logo`
- `organization.joinCode`
- `organization.isRegistryVerified`
- `organization.registryVerifiedAt`
- organization counters

## School media

School cover image and logo are managed by dedicated multipart endpoints instead of the generic settings `PATCH`. This keeps public profile data editable without allowing arbitrary image URLs through the settings form.

```text
POST   /api/v1/schools/memberships/{school_uuid}/settings/cover-image/
DELETE /api/v1/schools/memberships/{school_uuid}/settings/cover-image/
POST   /api/v1/schools/memberships/{school_uuid}/settings/logo/
DELETE /api/v1/schools/memberships/{school_uuid}/settings/logo/
```

`POST` accepts multipart field `image` and returns the full settings payload. The backend validates real image content with Pillow, accepts JPG, PNG and WebP, rejects corrupted or oversized source images, removes EXIF by re-encoding, normalizes output to WebP, verifies the final encoded size and stores the file through Django `default_storage`. The cover image is normalized to `1280x720`; the logo is normalized to `512x512`.

Upload throttles are intentionally strict: one cover-image upload and one logo upload per 12 hours for a given user and school. Deletes are limited separately to three operations per 12 hours. Settings responses include `data.mediaLimits.coverImage` and `data.mediaLimits.logo`, each with `available`, `retryAfterSeconds` and `availableAt`, so clients can disable upload controls before the user selects a file. Throttled responses return a friendly `detail`, `Retry-After` header and structured `mediaLimit` object instead of exposing DRF's default technical message.

## Frontend behavior

The frontend settings area maps the same payload into tabs:

- `Dane` edits the public profile, address, precise coordinates and contact details. Cover image and logo are edited through dedicated upload controls with cropping and are not part of the text settings form. It stores `openingHours` as a free multiline contact-hours description for the public profile, for example office, hotline and driving-hour notes in separate rows.
- `Organizacja` edits registry metadata and shows join code plus operational counters.
- `Preferencje` edits the school active/public visibility flag.
- `Godziny pracy` remains backed by the availability endpoint, not the settings endpoint.

When a settings form is saved, the frontend revalidates the school dashboard and settings pages so the overview card, header, Google Maps link and public-search visibility state stay consistent. The school overview reads those profile fields from the membership detail endpoint, while editing remains centralized in this settings endpoint.

## Demo data

`seed_demo_data` keeps one local staff school connected to `student@drively.com`: `AUTOWERA`. The account receives manager permissions for manual UI checks, while the seed reuses real offers and fleet from the public school seed and adds operational workflow data such as multi-stage enrollments, payments, documents, announcements, availability, vehicle states and lessons. Demo users use the `drively.com` domain, generated demo avatars, school cover images and school logos, and staff-oriented personas include owner, manager, instructor, instructor-in-two-schools, school-office and payments-staff accounts. `instructor-two-schools@drively.com` has active memberships in AUTOWERA and OSK Bulwar. Deprecated fictional staff schools are removed when the demo seed runs.
