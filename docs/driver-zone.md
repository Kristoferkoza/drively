# Strefa kierowcy

`/strefa-kierowcy` is the authenticated dashboard hub for content that does not belong to a single driving school course, but still helps learners and new drivers.

The sidebar label is `Strefa kierowcy`. The previous community placeholder was removed because the module is not a forum or social feed yet.

## Content areas

The first version groups published content into three sections:

- `Materiały edukacyjne` - videos, guides and extra learning materials from instructors or external creators.
- `Aktualności prawne` - legal and regulatory updates published by the Drively administration.
- `Oferty pracy` - job offers from transport, logistics and courier companies.

The page reads backend data from `/api/v1/driver-zone/posts/` through `driverZoneApiPaths.posts`. It currently renders the first published batch as a hub preview and groups cards by `kind` on the server-rendered page.

## Moderation rules

Legal updates are admin-only content. They should include a source label or source URL whenever the update references external legal information.

Educational materials and job offers may be submitted by external authors in future iterations, but they must enter the `PENDING` state first and only become visible after moderation changes them to `PUBLISHED`.

User submissions should enforce the backend cooldown from `DRIVER_ZONE_PUBLICATION_COOLDOWN_SECONDS`, currently 5 minutes between consecutive submissions from the same author. This keeps the module from becoming a spam feed before fuller moderation tooling exists.

## Frontend structure

Route-local code lives under:

```text
src/app/(dashboard)/strefa-kierowcy/
  components/
  lib/
```

- `lib/schemas.ts` validates driver-zone API payloads.
- `lib/api.ts` keeps server-only API reads.
- `lib/utils.ts` owns labels, icons, badge variants and section definitions.
- `DriverZoneSection` and `DriverZonePostCard` own the visual grouping and card layout.

Future submission forms should use normal server actions, shared form-field adapters and backend field-error mapping instead of adding client-only mock state.
