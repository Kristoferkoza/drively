# Strefa kierowcy

`apps.driver_zone` stores and exposes moderated content for the dashboard `Strefa kierowcy` module.

## Content model

`DriverZonePost` supports three content kinds:

- `EDUCATIONAL_MATERIAL` - extra videos, guides, checklists and learning resources from instructors or external creators.
- `LEGAL_UPDATE` - legal and regulatory updates. These are admin-only editorial posts.
- `JOB_OFFER` - job offers for drivers from transport, logistics, courier or passenger-transport companies.

Posts have a moderation status:

- `PENDING` - submitted and waiting for review.
- `PUBLISHED` - visible on `/api/v1/driver-zone/posts/` when `published_at` is not in the future.
- `REJECTED` - rejected by moderation.
- `ARCHIVED` - hidden without deleting historical data.

The first implementation exposes read-only published content. Future create endpoints should keep the same status model and should not publish user-submitted materials directly.

## API

Base path:

```text
/api/v1/driver-zone/
```

Endpoints:

- `GET posts/` - paginated list of published posts. Supports optional `kind`, `limit` and `offset` query params.
- `GET posts/<uuid>/` - detail of a single published post. The endpoint uses the same visibility rules as the list and returns `404` for unpublished or future-published content.
- `GET post-kinds/` - stable list of supported kind values and labels.

List responses use the shared `{ items, totalCount }` shape. The endpoint requires authentication because the feature lives inside the dashboard.

## Moderation and rate limits

Legal updates are expected to be created by staff/admin users only. They should include `source_label` or `source_url` when referencing external legal or regulatory information.

Educational materials and job offers may be submitted by external users in later iterations, but submissions must enter `PENDING` first. Moderation is responsible for setting `reviewed_by`, `reviewed_at`, `status` and `published_at`.

`DRIVER_ZONE_PUBLICATION_COOLDOWN_SECONDS` is set to 5 minutes. Future submission services should call `validate_publication_cooldown()` before creating a new user-submitted post to prevent spam bursts.

## Demo seed

`seed_demo_data` creates example published posts through `apps/common/demo_seed/driver_zone.py` so the dashboard page is not empty in local environments.
