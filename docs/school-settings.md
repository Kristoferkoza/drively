# School settings

School settings are managed from the school work panel and are scoped to an active staff membership.

Base path:

```text
/api/v1/schools/memberships/{school_uuid}/settings/
```

## Permissions

- `GET` requires `canViewSchoolSettings` or `canEditSchoolSettings`.
- `PATCH` requires `canEditSchoolSettings`.

The permission check is intentionally separate from other school modules so that staff members can view basic organization data without receiving access to pricing, staff, finances, or other operational areas.

## Response shape

The endpoint returns one settings payload split into three sections:

```json
{
  "data": {
    "uuid": "...",
    "name": "OSK AutoStart Warszawa",
    "description": "...",
    "city": "Warszawa",
    "street": "ul. Grójecka 12",
    "postalCode": "02-301",
    "latitude": 52.2146,
    "longitude": 20.9797,
    "phone": "+48 22 345 67 89",
    "email": "kontakt@example.com",
    "website": "https://example.com",
    "imageUrl": "https://example.com/school.jpg",
    "openingHours": "Pon-Pt 8:00-18:00"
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
    "name": "OSK AutoStart Warszawa Plus",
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
- `data.imageUrl`
- `data.openingHours`
- `organization.registryNumber`
- `organization.registryAuthority`
- `preferences.isActive`

Read-only fields:

- `data.uuid`
- `organization.joinCode`
- `organization.isRegistryVerified`
- `organization.registryVerifiedAt`
- organization counters

## Frontend behavior

The frontend settings area maps the same payload into tabs:

- `Dane` edits the public profile, address, precise coordinates and contact details.
- `Organizacja` edits registry metadata and shows join code plus operational counters.
- `Preferencje` edits the school active/public visibility flag.
- `Godziny pracy` remains backed by the availability endpoint, not the settings endpoint.

When a settings form is saved, the frontend revalidates the school dashboard and settings pages so the overview card, header, Google Maps link and public-search visibility state stay consistent. The school overview reads those profile fields from the membership detail endpoint, while editing remains centralized in this settings endpoint.

## Demo data

`seed_demo_data` keeps the two local staff schools connected to `student@drively.local` production-like enough for manual UI checks. `OSK AutoStart Warszawa` has three active course offers, a registered fleet for A1/B/B+E, weekly school and instructor availability, public/pending/hidden reviews and practical WORD attempts. `Ośrodek Szkolenia Kierowców V-Max` has six active offers across motorcycle, car and professional categories, a larger registered fleet and a separate WORD pass-rate history.
