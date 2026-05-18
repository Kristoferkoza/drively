# drively-backend

Startowa wersja backendu dla aplikacji Drively. Projekt jest przygotowany jako osobne repozytorium backendowe oparte o Django, Django REST Framework, JWT i PostgreSQL.

## Co zawiera

- Django 5.2 LTS + Django REST Framework.
- PostgreSQL uruchamiany przez Docker Compose.
- Osobny model użytkownika oparty o logowanie adresem e-mail.
- Rejestrację, logowanie JWT, refresh tokenów, logout z blacklistowaniem refresh tokena oraz endpoint `me`.
- Django Admin dla użytkowników, pytań, sesji egzaminu i odpowiedzi.
- Modele dla banku pytań teoretycznych, opcji odpowiedzi, sesji egzaminu, pytań w sesji i odpowiedzi użytkownika.
- Serwerową logikę egzaminu: losowanie zestawu 32 pytań, timer globalny, timer pytania, punktacja, próg zaliczenia i historia podejść.
- Endpointy API v1 zaprojektowane od zera, bez utrwalania tymczasowych endpointów z frontendu.
- Seed przykładowych pytań bez mediów.
- Testy dla najważniejszej logiki egzaminu.

## Wymagania

- Docker
- Docker Compose

## Pierwsze uruchomienie

Skopiuj plik środowiskowy:

```bash
cp .env.example .env
```

Uruchom kontenery:

```bash
docker compose up --build
```

W drugim terminalu wykonaj migracje:

```bash
docker compose exec backend python manage.py migrate
```

Załaduj przykładowe pytania:

```bash
docker compose exec backend python manage.py seed_theory_questions
```

Utwórz konto administratora:

```bash
docker compose exec backend python manage.py createsuperuser
```

Panel admina będzie dostępny pod adresem:

```text
http://localhost:8000/admin/
```

## Testy

```bash
docker compose exec backend pytest
```

## Formatowanie i lint

```bash
docker compose exec backend ruff check .
docker compose exec backend black --check .
```

## Główne endpointy

### Auth

```text
POST /api/v1/auth/register/
POST /api/v1/auth/token/
POST /api/v1/auth/token/refresh/
POST /api/v1/auth/logout/
GET  /api/v1/auth/me/
```

### Teoria

```text
GET  /api/v1/theory/questions/
POST /api/v1/theory/exam-sessions/
GET  /api/v1/theory/exam-sessions/{sessionId}/
POST /api/v1/theory/exam-sessions/{sessionId}/answers/
POST /api/v1/theory/exam-sessions/{sessionId}/finish/
GET  /api/v1/theory/exam-attempts/
```

## Przykładowy przepływ API

Rejestracja:

```bash
curl -X POST http://localhost:8000/api/v1/auth/register/ \
  -H "Content-Type: application/json" \
  -d '{"email":"test@example.com","password":"StrongPass123!","firstName":"Jan","lastName":"Kowalski"}'
```

Logowanie:

```bash
curl -X POST http://localhost:8000/api/v1/auth/token/ \
  -H "Content-Type: application/json" \
  -d '{"email":"test@example.com","password":"StrongPass123!"}'
```

Start egzaminu:

```bash
curl -X POST http://localhost:8000/api/v1/theory/exam-sessions/ \
  -H "Authorization: Bearer <ACCESS_TOKEN>"
```

Zapis odpowiedzi:

```bash
curl -X POST http://localhost:8000/api/v1/theory/exam-sessions/<SESSION_ID>/answers/ \
  -H "Authorization: Bearer <ACCESS_TOKEN>" \
  -H "Content-Type: application/json" \
  -d '{"questionId":"<QUESTION_ID>","selectedAnswer":"TAK"}'
```

## Ważne założenia startowe

- Pytania są trzymane w PostgreSQL.
- Poprawna odpowiedź nie jest wysyłana do klienta w trakcie egzaminu.
- Informacja `isCorrect` i `awardedPoints` nie jest wysyłana w trakcie trwającego egzaminu.
- Sesje egzaminu są przypisane do użytkownika.
- Sesje egzaminu są trwałe w bazie, więc nie znikają po odświeżeniu strony ani restarcie procesu.
- Media pytań są na razie opcjonalnymi polami URL/MIME w modelu. Seed ich nie używa.

## Proponowany pierwszy commit

```text
feat(backend): bootstrap django api with theory exam sessions
```
