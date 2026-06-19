# School settings

School settings live under:

```text
/szkoly/[uuid]/szkola/ustawienia
```

The settings area is available to staff memberships with the `schoolSettingsView` permission group. The `Godziny pracy` tab is also available to memberships with the `schoolAvailabilityManage` permission group, because availability has its own permission model. Data, organization and preferences forms become read-only when the user can view settings but does not have `canEditSchoolSettings`.

## Tabs

### Dane

Route:

```text
/szkoly/[uuid]/szkola/ustawienia/dane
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
- latitude and longitude,
- phone,
- email,
- website,
- image URL,
- opening hours.

### Godziny pracy

Route:

```text
/szkoly/[uuid]/szkola/ustawienia/dostepnosc
```

Backed by the existing availability endpoint:

```text
GET/PATCH /api/v1/schools/memberships/{school_uuid}/availability/
```

This tab stays separate from the settings endpoint because availability has its own weekly/date-exception model and validation rules. See [School availability](school-availability.md) for the editor flow, date exceptions and conflict behavior.

### Organizacja

Route:

```text
/szkoly/[uuid]/szkola/ustawienia/organizacja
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
/szkoly/[uuid]/szkola/ustawienia/preferencje
```

Backed by the `preferences` section of the settings payload.

Current editable preference:

- `isActive` — controls whether the school is active in the system and visible in public discovery flows.

## Client/server flow

- The settings layout filters available tabs on the server and passes only serializable tab values to `SchoolSettingsTabs`; the client component maps those values back to local tab metadata and icons.
- Pages fetch settings on the server with `getSchoolSettings()`.
- Client forms submit through `updateSchoolSettingsAction()`.
- Data, organization and preference forms use React Hook Form, shadcn `Form` primitives and section-specific Zod schemas before submitting to the shared action. Data fields are split into public, address/location, contact and links sections under `components/school-data-settings/*`. Organization metadata, counters and editable registry fields live under `components/school-organization-settings/*`.
- The data form sends latitude and longitude as numbers or `null`; both coordinate fields must be filled or cleared together.
- The action sends a partial nested payload to the backend, based on the edited tab.
- After successful save, the school dashboard, public Google Maps links and all settings tabs are revalidated. The main school overview card reads the same public-profile fields from the membership detail endpoint, so changes to profile data are visible without duplicating settings state in the UI.
- Toasts show success or backend validation errors.

## Important files

- `src/app/(dashboard)/szkoly/[uuid]/szkola/ustawienia/SchoolSettingsTabs.tsx`
- `src/app/(dashboard)/szkoly/[uuid]/szkola/ustawienia/lib/api.ts`
- `src/app/(dashboard)/szkoly/[uuid]/szkola/ustawienia/lib/actions.ts`
- `src/app/(dashboard)/szkoly/[uuid]/szkola/ustawienia/lib/schemas.ts`
- `src/app/(dashboard)/szkoly/[uuid]/szkola/ustawienia/components/SchoolDataSettingsForm.tsx`
- `src/app/(dashboard)/szkoly/[uuid]/szkola/ustawienia/components/school-data-settings/*`
- `src/app/(dashboard)/szkoly/[uuid]/szkola/ustawienia/components/SchoolOrganizationSettingsForm.tsx`
- `src/app/(dashboard)/szkoly/[uuid]/szkola/ustawienia/components/school-organization-settings/*`
- `src/app/(dashboard)/szkoly/[uuid]/szkola/ustawienia/components/SchoolPreferencesSettingsForm.tsx`
