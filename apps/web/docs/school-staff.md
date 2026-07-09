# School staff

The school staff module lets authorized school users browse staff, review pending join requests and inspect a staff member's students, lessons, permissions and availability. The top-level staff area uses a route-backed `TabNav`, so users can link directly to the staff list or pending join requests.

The staff pages live under:

```text
/szkoly/[uuid]/pracownicy              # Zespół
/szkoly/[uuid]/pracownicy/oczekujacy   # Zgłoszenia
/szkoly/[uuid]/pracownicy/[staffuuid]  # Szczegóły pracownika
```

Implementation files:

```text
src/app/(dashboard)/szkoly/[uuid]/pracownicy/page.tsx
src/app/(dashboard)/szkoly/[uuid]/pracownicy/[staffuuid]/page.tsx
src/app/(dashboard)/szkoly/[uuid]/pracownicy/oczekujacy/page.tsx
src/app/(dashboard)/szkoly/[uuid]/pracownicy/components
  - StaffAreaShell.tsx
src/app/(dashboard)/szkoly/[uuid]/pracownicy/lib
src/app/(dashboard)/szkoly/[uuid]/pracownicy/oczekujacy/components
src/app/(dashboard)/szkoly/[uuid]/pracownicy/oczekujacy/lib
```

## Access rules

The staff list, staff area wrapper and staff details require the `staffView` permission group.

The pending join requests page and the `Zgłoszenia` tab require the `staffManage` permission group.

Permission groups are resolved in:

```text
src/lib/work-permissions/access.ts
src/app/(dashboard)/szkoly/[uuid]/lib/access.ts
```

`staffView` is satisfied by one of:

```text
canViewStaff
canManageStaff
canManageStaffPermissions
```

`staffManage` is satisfied by one of:

```text
canManageStaff
canManageStaffPermissions
```

## Staff list

The staff list page loads school access, then fetches staff from the membership-scoped API.

Backend endpoint:

```text
GET /api/v1/schools/memberships/{school_uuid}/staff/
```

Frontend query params are loaded in `lib/searchParams.ts` and mapped in `lib/api.ts`.

Supported filters:

```text
szukaj       -> search
rola         -> role
status       -> status
dostep       -> access
sortowanie   -> sortBy
page/pageSize -> limit/offset
```

Available option groups live in `lib/constants.ts`:

```text
roleOptions
sortByOptions
statusOptions
accessOptions
```

The response shape is validated by `staffSchema`:

```ts
{
    items: StaffMember[];
    totalCount: number;
    pendingRequestsCount: number;
}
```

`StaffList` renders URL-backed filters, the shared `StaticTable`, columns from `components/columns.tsx` and shared pagination.

The staff list and pending requests pages share `StaffAreaShell`, which owns the area header, return link to the school dashboard and route-backed tabs from `src/app/(dashboard)/szkoly/[uuid]/_shared/lib/schoolAreaNavigation.ts`. The `Zespół` tab is visible to users with staff view access. The `Zgłoszenia` tab is visible only to users who can manage staff or staff permissions. If the current user can review staff requests and there are pending requests, the staff list tab also shows a compact warning notice with a link to `/pracownicy/oczekujacy`.

## Staff member details

The details page reads:

```text
GET /api/v1/schools/memberships/{school_uuid}/staff/{staff_uuid}/
```

`403` and `404` responses return `null` and render `notFound()`.

The details payload includes:

```text
uuid
firstName
lastName
email
phoneNumber
position
status
permissions
joinDate
schoolUuid
categories
activeStudents
upcomingLessons
lessonHistory
weeklyAvailability
dateExceptions
```

The UI displays:

- summary tiles for active students, upcoming lessons and categories,
- active student links back to the school student details route,
- upcoming and historical lessons with the shared `LessonStatusBadge`,
- contact card with email and optional phone action,
- enabled permissions as badges,
- weekly availability,
- date exceptions and leave/availability overrides.

`components/StaffMemberDetails.tsx` stays a composition-only layout component. Independent detail sections live in focused files:

```text
StaffSummaryTiles.tsx
StaffStudentsList.tsx
StaffLessonsList.tsx
StaffContactCard.tsx
StaffPermissionsCard.tsx
StaffAvailabilityCard.tsx
StaffDateExceptionsCard.tsx
```

Internal navigation from detail sections should use `next/link`. Protocol actions such as `tel:` remain plain anchors inside `Button asChild`. Empty staff-detail subsections, including students, lessons and date exceptions, should use the shared `EmptyState` with the `inline` variant.

The details page is currently read-only. Staff edits and permission management should be added as explicit mutations instead of hidden inline changes.

## Pending staff requests

The pending page uses `EmptyState` when there are no requests waiting for approval.

The pending page reads:

```text
GET /api/v1/schools/memberships/{school_uuid}/join-requests/
```

It also displays the school join code through `SchoolCodeDisplay`, using `schoolDetails.joinCode` from the membership details payload.

Pending request items include:

```text
uuid
firstName
lastName
email
phoneNumber
requestDate
status
```

Approve and reject actions call the same action endpoint with a different action segment:

```text
POST /api/v1/schools/memberships/{school_uuid}/join-requests/{request_uuid}/approve/
POST /api/v1/schools/memberships/{school_uuid}/join-requests/{request_uuid}/reject/
```

Successful mutations revalidate:

```text
/szkoly/{schoolUuid}/pracownicy
/szkoly/{schoolUuid}/pracownicy/oczekujacy
```

The client list shows success/error toasts returned by the server actions.

## Relationship with availability and lessons

Staff details reuse shared schemas from:

```text
src/lib/availability/schemas.ts
src/lib/lesson/schemas.ts
src/lib/time
```

Availability shown on staff details is read-only and reflects backend state. Editing recurring availability and date exceptions belongs to the school availability module, not the staff detail page.

Lesson rows use shared lesson status helpers from:

```text
src/lib/status/lessons.ts
```

## Maintenance rules

- Keep the top-level staff list and pending-request pages wrapped with `StaffAreaShell` so the area header and tabs stay consistent.
- Keep staff endpoint builders in `src/server/api-paths/schools.ts`.
- Keep access checks at page level before fetching sensitive staff details.
- Keep staff list filters URL-backed and paginated.
- Keep pending join-request mutations limited to explicit approve/reject actions.
- If staff editing or permission editing is added, document the new mutation endpoint and revalidation paths here.
