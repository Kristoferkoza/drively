# Profile

The profile area lives under:

```text
src/app/(dashboard)/profil/
```

The profile route redirects to the first tab:

```text
/profil -> /profil/dane
```

Tabs are defined in:

```text
src/app/(dashboard)/profil/lib/constants.ts
```

Current tabs:

```text
/profil/dane              Personal data
/profil/zdjecie           Profile photo upload and cropping
/profil/konto             Account metadata and email verification
/profil/powiazania        Student and instructor connections
/profil/bezpieczenstwo    Password and login history
/profil/preferencje       Notification and UI preferences
/profil/akcje             Logout and account deactivation
```

## Personal data

Implementation files:

```text
src/app/(dashboard)/profil/dane/page.tsx
src/app/(dashboard)/profil/dane/components/ProfilePersonalTab.tsx
src/app/(dashboard)/profil/dane/components/ProfileReadOnlyFields.tsx
src/app/(dashboard)/profil/dane/components/ProfileEditableFields.tsx
src/app/(dashboard)/profil/dane/components/ReadOnlyProfileField.tsx
src/app/(dashboard)/profil/dane/lib/actions.ts
src/app/(dashboard)/profil/dane/lib/schemas.ts
src/app/(dashboard)/profil/lib/profile.ts
```

The page loads the current user from the shared server auth helper and redirects to `/logowanie` when no user is available.

Read endpoint:

```text
GET /api/v1/auth/me/
```

Editable fields:

```text
firstName
lastName
birthDate
phone
```

Read-only fields:

```text
uuid
email
```

Saving personal data calls:

```text
PATCH /api/v1/auth/me/
```

The form requires `confirmAccuracy` before saving. `email` remains hidden because it is read-only in this flow, and the save action sends only editable personal-data fields to the backend. Avatar updates are handled by a dedicated profile-photo tab rather than by the personal-data form.

## Profile photo

Implementation files:

```text
src/app/(dashboard)/profil/zdjecie/page.tsx
src/app/(dashboard)/profil/zdjecie/components/ProfileAvatarTab.tsx
src/app/(dashboard)/profil/zdjecie/lib/actions.ts
src/components/image-upload/ImageUploadControl.tsx
src/components/image-upload/ImageCropDialog.tsx
src/components/image-upload/ImageDropzone.tsx
src/components/image-upload/MediaUploadLimitNotice.tsx
src/components/image-upload/useImageUploadState.ts
```

The profile-photo tab renders a larger current-avatar preview next to the cropped upload flow. Avatar mutations live in the photo tab actions rather than in the personal-data actions, because uploading an avatar is a separate operation from editing profile fields.

The shared image upload flow is split into small components: the container wires server actions and state, the dropzone handles file selection, the crop dialog handles framing/preview, and the limit notice renders the locked state. The crop dialog keeps a large responsive work area with a centered crop frame that is smaller than the editing surface, supports dragging the image underneath the frame, exposes a zoom slider, renders a live preview of the final crop and exports the selected 1:1 area as a `512x512` WebP file.

Upload and delete calls use `POST/DELETE /api/v1/auth/me/avatar/`. The tab reads `mediaLimits.avatar` from `GET /api/v1/auth/me/`, shows when the 12-hour upload window is locked and disables file selection until the backend-provided `availableAt` time. If a `429` is still returned, the shared control reads the structured `mediaLimit` object from the error response, updates the local limit state and shows a friendly message.

## Account tab

Implementation files:

```text
src/app/(dashboard)/profil/konto/page.tsx
src/app/(dashboard)/profil/konto/components/ProfileAccountTab.tsx
src/app/(dashboard)/profil/konto/components/AccountStatusTile.tsx
src/app/(dashboard)/profil/konto/components/AccountSecurityTile.tsx
src/app/(dashboard)/profil/konto/components/AccountVerificationPanel.tsx
src/app/(dashboard)/profil/konto/lib/actions.ts
src/app/(dashboard)/profil/konto/lib/email-verification-actions.ts
src/app/(dashboard)/profil/konto/lib/schemas.ts
```

The account tab reads account metadata from:

```text
GET /api/v1/auth/account/
```

Displayed account fields include:

```text
createdAt
lastLoginAt
status
verificationStatus
emailVerifiedAt
twoFactorEnabled
lastPasswordChangeAt
```

`verificationStatus` is transformed into `isVerified` for the UI. Unverified or pending accounts can request a new verification email from the authenticated profile context.

Verification request endpoint:

```text
POST /api/v1/auth/email/verification/request/
```

## Connections tab

Implementation files:

```text
src/app/(dashboard)/profil/powiazania/page.tsx
src/app/(dashboard)/profil/powiazania/components/ProfileConnectionsTab.tsx
src/app/(dashboard)/profil/powiazania/components/student
src/app/(dashboard)/profil/powiazania/components/instructor
src/app/(dashboard)/profil/powiazania/lib/api.ts
src/app/(dashboard)/profil/powiazania/lib/schemas.ts
```

The tab reads the user's student and instructor relationships from:

```text
GET /api/v1/schools/connections/
```

Student course cards show:

```text
course uuid
license category
course label
course status
school name and city
instructor name and phone
start date
last lesson
next lesson
progress for theory, first aid and practice
```

Course status labels, badge variants and active-card styling come from `src/lib/status/courses.ts` so the profile connection view stays aligned with `moje-kursy`.

Instructor affiliation cards show:

```text
school uuid
school name and city
teaching categories
active students
next lesson
permissions
```

This tab is read-only. Mutations for joining schools, enrolling in courses or changing instructor assignments live in their domain modules, not inside the profile tab.

## Security tab

Implementation files:

```text
src/app/(dashboard)/profil/bezpieczenstwo/page.tsx
src/app/(dashboard)/profil/bezpieczenstwo/components/ProfileSecurityTab.tsx
src/app/(dashboard)/profil/bezpieczenstwo/components/ChangePasswordCard.tsx
src/app/(dashboard)/profil/bezpieczenstwo/components/LoginHistoryCard.tsx
src/app/(dashboard)/profil/bezpieczenstwo/lib/api.ts
src/app/(dashboard)/profil/bezpieczenstwo/lib/actions.ts
src/app/(dashboard)/profil/bezpieczenstwo/lib/schemas.ts
```

Security data is read from:

```text
GET /api/v1/auth/profile/security/
```

If the backend read fails, the frontend renders an empty login history instead of failing the whole profile page.

Password change calls:

```text
POST /api/v1/auth/password/change/
```

The form validates:

```text
currentPassword
newPassword
confirmPassword
```

The new password must have at least 10 characters and match confirmation. Backend `400` validation messages are surfaced to the user.

## Preferences tab

Implementation files:

```text
src/app/(dashboard)/profil/preferencje/page.tsx
src/app/(dashboard)/profil/preferencje/components/ProfilePreferencesTab.tsx
src/app/(dashboard)/profil/preferencje/lib/actions.ts
src/app/(dashboard)/profil/preferencje/lib/schemas.ts
```

Preferences are read and saved through:

```text
GET   /api/v1/auth/preferences/
PATCH /api/v1/auth/preferences/
```

The schema includes delivery channels, notification types and `showLearningSection`. The learning-section preference updates dashboard navigation optimistically. The detailed behavior is documented in `docs/profile-preferences.md`.

## Actions tab

Implementation files:

```text
src/app/(dashboard)/profil/akcje/page.tsx
src/app/(dashboard)/profil/akcje/components/ProfileActionsTab.tsx
src/app/(dashboard)/profil/akcje/components/LogoutCard.tsx
src/app/(dashboard)/profil/akcje/components/DeleteAccountCard.tsx
src/app/(dashboard)/profil/akcje/components/delete-account-card/*
src/app/(dashboard)/profil/akcje/lib/actions.ts
src/app/(dashboard)/profil/akcje/lib/schemas.ts
```

The logout card uses the auth logout route/action documented in `docs/auth-flows.md`.

Account deactivation calls:

```text
DELETE /api/v1/auth/account/
```

The action sends:

```text
confirmation
refresh
```

The confirmation value must match `DELETE_ACCOUNT_CONFIRM_PHRASE`. `DeleteAccountCard` keeps the card shell small and delegates dialog copy, confirmation form and submit state to `components/delete-account-card/*`. On a successful `204` response, the frontend clears auth cookies.

## Maintenance rules

- Keep profile tab order in `src/app/(dashboard)/profil/lib/constants.ts`.
- Keep account metadata read-only unless the backend exposes a dedicated mutation.
- Keep profile personal data mutations scoped to fields that are actually editable in the UI.
- Keep profile connections read-only; domain-specific mutations should stay in course, school or enrollment modules.
- Update this document whenever a tab gains a new backend field, mutation or side effect outside the profile page.
