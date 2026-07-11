# API contract checklist

## Backend
- URL and method
- request serializer and write-only/read-only fields
- selector/service behavior
- object and school membership authorization
- pagination/filter/order semantics
- response serializer, nullability and stable identifiers
- status codes and error payloads
- schema/documentation

## Web
- `src/server/api-paths`
- authenticated fetcher or server action
- Zod response/request schemas
- local types and cache revalidation
- loading, empty, forbidden, not-found and validation states

## Mobile
- API path and Bearer auth behavior
- Zod boundary
- React Query key, invalidation and retry behavior
- refresh-token failure behavior
- mobile-specific loading, offline-adjacent and error UX

## Rollout
- additive backend compatibility
- consumer migration order
- removal only after all consumers are updated
