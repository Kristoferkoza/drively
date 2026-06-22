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
    "imageUrl": "https://example.com/school.jpg",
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

- `Dane` edits the public profile, address, precise coordinates and contact details. It stores `openingHours` as a free multiline contact-hours description for the public profile, for example office, hotline and driving-hour notes in separate rows.
- `Organizacja` edits registry metadata and shows join code plus operational counters.
- `Preferencje` edits the school active/public visibility flag.
- `Godziny pracy` remains backed by the availability endpoint, not the settings endpoint.

When a settings form is saved, the frontend revalidates the school dashboard and settings pages so the overview card, header, Google Maps link and public-search visibility state stay consistent. The school overview reads those profile fields from the membership detail endpoint, while editing remains centralized in this settings endpoint.

## Demo data

`seed_demo_data` keeps one local staff school connected to `student@drively.com`: `AUTOWERA`. The account receives manager permissions for manual UI checks, while the seed reuses real offers and fleet from the public school seed and adds operational workflow data such as multi-stage enrollments, payments, documents, announcements, availability, vehicle states and lessons. Demo users use the `drively.com` domain, and staff-oriented personas include owner, manager, instructor, instructor-in-two-schools, school-office and payments-staff accounts. `instructor-two-schools@drively.com` has active memberships in AUTOWERA and OSK Bulwar. Deprecated fictional staff schools are removed when the demo seed runs.
