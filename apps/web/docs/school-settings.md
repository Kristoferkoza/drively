# School settings

School settings are part of the top-level `Szkoła` area. They are no longer grouped under a nested `/ustawienia` route, because the school area should use a single `TabNav`.

## Tabs and routes

### Dane szkoły

Route:

```text
/szkoly/[uuid]/szkola/dane
```

Backed by:

```text
GET/PATCH /api/v1/schools/memberships/{school_uuid}/settings/
```

This tab edits the `data` section of the settings payload:

- school name,
- description,
- city,
- street,
- postal code,
- phone,
- latitude and longitude,
- email,
- website,
- opening hours / contact hours.

Cover image and logo are managed next to the data form, but they use dedicated upload endpoints instead of text fields. The cover image uses a 16:9 crop, while the logo uses a square crop. The settings payload includes `data.mediaLimits.coverImage` and `data.mediaLimits.logo`; the UI uses those values to show a locked state and disable file selection before the user reaches the crop dialog when the 12-hour upload limit has already been used.

### Organizacja

Route:

```text
/szkoly/[uuid]/szkola/organizacja
```

Backed by the `organization` section of the settings payload.

Editable fields:

- registry number,
- registry authority.

Read-only information:

- staff join code,
- registry verification state,
- active staff count,
- active vehicle count,
- active course offer count,
- active student count.

The counter tiles link to the related school panel modules.

### Preferencje

Route:

```text
/szkoly/[uuid]/szkola/preferencje
```

Backed by the `preferences` section of the settings payload.

Current editable preference:

- `isActive` — controls whether the school is active in the system and visible in public discovery flows.

## Client/server flow

- Pages fetch settings on the server with `getSchoolSettings()`.
- Client forms submit through `updateSchoolSettingsAction()`.
- Data, organization and preference forms use React Hook Form, shadcn `Form` primitives and section-specific Zod schemas before submitting to the shared action.
- Data fields are split into public, address, phone, coordinates, contact-hours and links sections under `components/school-data-settings/*`. The data form no longer contains media upload controls; it only saves text/contact/location settings.
- School media controls live in a separate `SchoolMediaSettingsSection` card rendered on the data settings page, outside the data form. It contains a live preview of the school card plus separate upload panels for the cover image and logo, so media changes do not feel like part of the regular text-field save flow. The section reuses the shared image upload/crop components for cover image and logo uploads. The shared flow is split into `ImageUploadControl`, `ImageDropzone`, `ImageCropDialog`, `MediaUploadLimitNotice` and `useImageUploadState`, so cropper UX, including dragging under the frame and mouse-wheel zoom over the editing area, and limit handling stay consistent with the profile-photo tab. Each upload warns about the 12-hour change limit and reads the structured `mediaLimit` object from a throttled `429` response to update the locked state immediately.
- Organization metadata, counters and editable registry fields live under `components/school-organization-settings/*`.
- The data form sends latitude and longitude as numbers or `null`; both coordinate fields must be filled or cleared together and are rendered as one two-column coordinates row.
- The opening-hours field is a multiline contact-hours textarea with quick templates for office, hotline, driving-hours and appointment-only descriptions. The backend still stores it as one `openingHours` string. Public rendering parses new lines and legacy semicolon-separated values into readable contact-hour rows.
- The action sends a partial nested payload to the backend, based on the edited tab.
- Media actions send multipart `image` payloads to `cover-image/` and `logo/`, then revalidate the school dashboard, settings tabs and public search/detail pages.
- After successful save, the school dashboard and all top-level school settings tabs are revalidated.
- Toasts show success or backend validation errors.

## Important files

- `src/app/(dashboard)/szkoly/[uuid]/szkola/dane/page.tsx`
- `src/app/(dashboard)/szkoly/[uuid]/szkola/organizacja/page.tsx`
- `src/app/(dashboard)/szkoly/[uuid]/szkola/preferencje/page.tsx`
- `src/app/(dashboard)/szkoly/[uuid]/szkola/lib/settings/api.ts`
- `src/app/(dashboard)/szkoly/[uuid]/szkola/lib/settings/actions.ts`
- `src/app/(dashboard)/szkoly/[uuid]/szkola/lib/settings/schemas.ts`
- `src/app/(dashboard)/szkoly/[uuid]/szkola/components/settings/SchoolDataSettingsForm.tsx`
- `src/app/(dashboard)/szkoly/[uuid]/szkola/components/settings/SchoolMediaSettingsSection.tsx`
- `src/app/(dashboard)/szkoly/[uuid]/szkola/components/settings/school-data-settings/*`
- `src/app/(dashboard)/szkoly/[uuid]/szkola/components/settings/SchoolOrganizationSettingsForm.tsx`
- `src/app/(dashboard)/szkoly/[uuid]/szkola/components/settings/school-organization-settings/*`
- `src/app/(dashboard)/szkoly/[uuid]/szkola/components/settings/SchoolPreferencesSettingsForm.tsx`
