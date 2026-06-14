# Auth flows

Authentication pages live under:

```text
src/app/(auth)/
```

The authenticated dashboard session is backed by HTTP-only cookies and the backend auth API. Public auth pages use server actions for validation and mutation, while protected dashboard routes read the current user through the shared server API client.

## Routes

```text
/logowanie                         Login form
/rejestracja                       Registration wizard
/sprawdz-email                     Email-verification request and resend screen
/potwierdz-email/[uid]/[token]     Email-verification confirmation
/zapomnialem-hasla                 Password-reset request
/reset-hasla/[uid]/[token]         Password-reset confirmation
/wyloguj                           Logout route
```

All auth pages share `src/app/(auth)/layout.tsx` and the visual side panel from `components/AuthVisualGradient.tsx`.

## Session cookies and refresh

Successful login stores backend tokens in HTTP-only cookies:

```text
drively_access    15 minutes
drively_refresh   7 days
```

Cookie names and options are centralized in:

```text
src/lib/auth/cookies.ts
src/server/auth/tokens.ts
```

`src/middleware.ts` refreshes the access token for protected dashboard routes when the access cookie is missing but a refresh cookie is still present. Server API calls use the access token and can also trigger the shared refresh path through the API client.

The public root route `/` also uses this refresh path. It renders the landing page for guests, but redirects authenticated users to `/strona-glowna`. Dashboard routes covered by middleware include:

```text
/
/moje-kursy
/powiadomienia
/profil
/strefa-kierowcy
/strona-glowna
/szkoly
/teoria
/wyszukiwarka
/api/theory
```

## Login

The login page is implemented by:

```text
src/app/(auth)/logowanie/page.tsx
src/app/(auth)/logowanie/components/LoginForm.tsx
src/app/(auth)/logowanie/lib/actions.ts
src/app/(auth)/logowanie/lib/service.ts
src/app/(auth)/logowanie/lib/gateway.ts
```

The client submits `email` and `password` to the `login` server action. The action validates fields with `loginSchema`, then calls `loginService`.

Backend endpoint:

```text
POST /api/v1/auth/token/
```

Successful response handling:

1. read `access` and `refresh` tokens from the backend response,
2. store them in HTTP-only cookies,
3. redirect the user to `/strona-glowna`.

The `/` landing route checks the current user server-side. Authenticated users should not stay on the marketing landing page after opening `/`; they are redirected to `/strona-glowna`, where the dashboard layout continues the usual email-verification guard.

If the backend returns an `email_not_verified` code, the service redirects to:

```text
/sprawdz-email?email={email}
```

Other invalid credential responses return the standard invalid-data form message.

## Registration

Registration is a multi-step client wizard implemented by:

```text
src/app/(auth)/rejestracja/components/RegisterWizard.tsx
src/app/(auth)/rejestracja/components/StepPersonal.tsx
src/app/(auth)/rejestracja/components/StepConfirmation.tsx
src/app/(auth)/rejestracja/lib/actions.ts
src/app/(auth)/rejestracja/lib/service.ts
src/app/(auth)/rejestracja/lib/gateway.ts
src/app/(auth)/rejestracja/lib/schemas.ts
```

The wizard collects:

```text
firstName
lastName
birthDate
email
phone
password
confirmPassword
confirmData
acceptTerms
acceptPrivacy
```

The client sends one serialized `payload` field to the `register` server action. The action parses JSON, validates it with `registerSchema`, removes `confirmPassword` from the API payload and calls the backend registration endpoint.

Backend endpoint:

```text
POST /api/v1/auth/register/
```

A successful `201` response redirects to:

```text
/sprawdz-email?email={email}
```

`400` and `409` responses are shown as user-facing validation or conflict messages.

## Email verification request and resend

The check-email page is implemented by:

```text
src/app/(auth)/sprawdz-email/page.tsx
src/app/(auth)/sprawdz-email/components/CheckEmailCard.tsx
src/app/(auth)/sprawdz-email/actions.ts
```

The page accepts an optional `email` search param, usually coming from registration or an unverified login attempt. Users can request another verification message.

Backend endpoint:

```text
POST /api/v1/auth/email/verification/request/
```

The action accepts either the public email value from the form or, in the profile account tab, the authenticated user context. User-facing auth views only display neutral delivery messages; development-only verification links returned by the backend are not exposed in the UI.

## Email verification confirmation

The confirmation route is implemented by:

```text
src/app/(auth)/potwierdz-email/[uid]/[token]/page.tsx
src/app/(auth)/potwierdz-email/lib/actions.ts
```

The route reads `uid` and `token` from the URL and posts them to the backend.

Backend endpoint:

```text
POST /api/v1/auth/email/verification/confirm/
```

Invalid, expired or malformed links return a user-facing message. Successful confirmation lets the user continue to login.

## Password reset request

The forgot-password page is implemented by:

```text
src/app/(auth)/zapomnialem-hasla/page.tsx
src/app/(auth)/zapomnialem-hasla/lib/actions.ts
src/app/(auth)/zapomnialem-hasla/lib/schemas.ts
```

The user submits an email address. The frontend intentionally shows a neutral success state when the backend accepts the request, so the page does not reveal whether the account exists.

Backend endpoint:

```text
POST /api/v1/auth/password/reset/request/
```

Development-only reset links returned by the backend are intentionally not exposed in the user-facing UI. The page always directs the user to their mailbox after a successful request.

## Password reset confirmation

The reset-password route is implemented by:

```text
src/app/(auth)/reset-hasla/[uid]/[token]/page.tsx
src/app/(auth)/reset-hasla/[uid]/[token]/components/ResetPasswordForm.tsx
src/app/(auth)/reset-hasla/lib/actions.ts
src/app/(auth)/reset-hasla/lib/schemas.ts
```

The page reads `uid` and `token` from the URL. The form validates `newPassword` and `confirmPassword`, then submits the full payload to the backend.

Backend endpoint:

```text
POST /api/v1/auth/password/reset/confirm/
```

The frontend displays the first backend validation message when the reset link or password payload is invalid.

## Logout

Logout is implemented by:

```text
src/app/(auth)/wyloguj/page.tsx
src/app/(auth)/wyloguj/actions.ts
```

The action attempts backend logout when both access and refresh cookies exist, then clears local auth cookies regardless of backend response.

Backend endpoint:

```text
POST /api/v1/auth/logout/
```

The backend receives the refresh token in the request body and the access token in the `Authorization` header.

## Social login buttons

The login page contains Google and Facebook buttons with dedicated icon/button components:

```text
src/app/(auth)/logowanie/components/GoogleButton.tsx
src/app/(auth)/logowanie/components/FacebookButton.tsx
```

These buttons are the only auth UI exceptions allowed to follow provider-specific visual requirements, including font-weight requirements.

## Maintenance rules

- Keep backend auth endpoints in `src/server/api-paths/auth.ts`.
- Keep token cookie names, max age and security options in `src/lib/auth/cookies.ts`.
- Do not add client-readable token storage.
- Keep public auth mutations as server actions; do not call the backend directly from client components.
- When the backend adds new auth response codes, document their redirect or error-message behavior here.
