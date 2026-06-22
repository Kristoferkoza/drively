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
- image URL,
- opening hours / contact hours.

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
- Data fields are split into public, address, phone, coordinates, contact-hours and links sections under `components/school-data-settings/*`.
- Organization metadata, counters and editable registry fields live under `components/school-organization-settings/*`.
- The data form sends latitude and longitude as numbers or `null`; both coordinate fields must be filled or cleared together and are rendered as one two-column coordinates row.
- The opening-hours field is a multiline contact-hours textarea with quick templates for office, hotline, driving-hours and appointment-only descriptions. The backend still stores it as one `openingHours` string. Public rendering parses new lines and legacy semicolon-separated values into readable contact-hour rows.
- The action sends a partial nested payload to the backend, based on the edited tab.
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
- `src/app/(dashboard)/szkoly/[uuid]/szkola/components/settings/school-data-settings/*`
- `src/app/(dashboard)/szkoly/[uuid]/szkola/components/settings/SchoolOrganizationSettingsForm.tsx`
- `src/app/(dashboard)/szkoly/[uuid]/szkola/components/settings/school-organization-settings/*`
- `src/app/(dashboard)/szkoly/[uuid]/szkola/components/settings/SchoolPreferencesSettingsForm.tsx`
