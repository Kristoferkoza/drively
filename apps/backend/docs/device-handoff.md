# Przenoszenie pracy między urządzeniami

Ten dokument opisuje stały backendowy checklist do wykonania przy przejściu z jednego urządzenia na drugie. Celem jest uniknięcie pracy na nieaktualnej gałęzi, brakujących kontenerach, lokalnym `.env` albo niezsynchronizowanej bazie danych.

## Zasady

- Nie przenoś katalogów i plików generowanych przez środowisko, np. `__pycache__`, `.pytest_cache`, lokalnych dumpów bazy, wolumenów Podmana/Dockera ani plików multimediów testowych.
- Nie commituj `.env`; przenieś wartości ręcznie z bezpiecznego miejsca albo odtwórz je z `.env.example` i dokumentacji środowiska.
- Przed zmianą urządzenia doprowadź repozytorium do czytelnego stanu: commit, stash albo świadoma lista plików roboczych.
- Na nowym urządzeniu zawsze uruchom migracje, testy i podstawowy health-check Django przed dalszą pracą.

## Stare urządzenie

Sprawdź aktualny branch i lokalne zmiany:

```powershell
git branch --show-current
git status --short
```

Jeśli są lokalne zmiany, zapisz je jako commit albo stash:

```powershell
git add .
git commit -m "chore: save backend work before device handoff"
```

albo, gdy zmiany nie są jeszcze gotowe na commit:

```powershell
git stash push -u -m "backend handoff"
```

Wypchnij aktualny branch:

```powershell
git push
```

Zanotuj dane lokalne, które nie powinny trafić do repozytorium:

- wartości z `.env`, szczególnie sekrety OAuth, SMTP, S3/R2/MinIO i `DJANGO_SECRET_KEY`,
- aktywny branch,
- czy używasz Dockera czy Podmana,
- czy lokalna baza ma dane, które chcesz odtworzyć na nowym urządzeniu,
- ścieżki do lokalnych plików importu, np. katalogu z pytaniami teoretycznymi albo mediami.

Jeśli potrzebujesz przenieść lokalne dane demo lub stan bazy, przygotuj świadomy dump zamiast kopiować wolumeny kontenerów między urządzeniami:

```powershell
podman compose exec backend python manage.py dumpdata --exclude contenttypes --exclude auth.permission --indent 2 > drively-local-data.json
```

Traktuj taki dump jak dane wrażliwe, jeśli zawiera użytkowników, maile, płatności albo dane szkół.

## Nowe urządzenie

Sklonuj repozytorium albo przejdź do istniejącej kopii i pobierz aktualny stan:

```powershell
git fetch --all --prune
git switch <nazwa-brancha>
git pull --ff-only
```

Odtwórz lokalny plik środowiskowy:

```powershell
Copy-Item .env.example .env
```

Uzupełnij `.env` wartościami używanymi lokalnie. Minimalny zestaw powinien pozwolić uruchomić Django, PostgreSQL i integrację z frontendem:

```dotenv
DJANGO_DEBUG=True
DJANGO_ALLOWED_HOSTS=localhost,127.0.0.1
DJANGO_CORS_ALLOWED_ORIGINS=http://localhost:3001
FRONTEND_APP_URL=http://localhost:3001
POSTGRES_DB=drively
POSTGRES_USER=drively
POSTGRES_PASSWORD=drively
POSTGRES_HOST=db
POSTGRES_PORT=5432
```

Zbuduj i uruchom kontenery:

```powershell
podman compose up --build -d
```

Zastosuj migracje:

```powershell
podman compose exec backend python manage.py migrate
```

Jeśli masz dump danych z poprzedniego urządzenia, wgraj go świadomie po migracjach:

```powershell
podman compose exec -T backend python manage.py loaddata - < drively-local-data.json
```

Jeśli nie przenosisz lokalnej bazy, odtwórz dane demo:

```powershell
podman compose exec backend python manage.py seed_demo_data
```

Zweryfikuj projekt:

```powershell
podman compose exec backend python manage.py check
podman compose exec backend pytest
```

Opcjonalnie uruchom lint i format check:

```powershell
podman compose exec backend ruff check .
podman compose exec backend black --check .
```

Backend działa domyślnie na porcie `8000`. Po uruchomieniu sprawdź:

```text
http://localhost:8000/admin/
http://localhost:8000/api/docs/
http://localhost:8000/api/schema/
```

## Po przeniesieniu stashy

Jeśli na starym urządzeniu użyto `git stash`, po pobraniu brancha na nowym urządzeniu sprawdź i przywróć stash:

```powershell
git stash list
git stash show --stat stash@{0}
git stash pop stash@{0}
```

Po przywróceniu zmian ponownie uruchom:

```powershell
podman compose exec backend python manage.py check
podman compose exec backend pytest
```

## Szybki wariant codzienny

Gdy repozytorium jest już skonfigurowane na nowym urządzeniu, najczęściej wystarczy:

```powershell
git fetch --all --prune
git pull --ff-only
podman compose up -d
podman compose exec backend python manage.py migrate
podman compose exec backend python manage.py check
podman compose exec backend pytest
```

## Gdy zmienił się seed lub migracje

Po zmianach w migracjach albo seedzie demo uruchom dodatkowo:

```powershell
podman compose exec backend python manage.py migrate
podman compose exec backend python manage.py seed_demo_data
podman compose exec backend pytest tests/test_demo_seed.py
```

Jeśli seed ma być prezentacyjny, sprawdź go na świeżej bazie przed demo, zamiast polegać wyłącznie na starej lokalnej bazie z poprzedniego urządzenia.
