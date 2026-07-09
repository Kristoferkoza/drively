# Przenoszenie pracy między urządzeniami

Ten dokument opisuje stały frontendowy checklist do wykonania przy przejściu z jednego urządzenia na drugie. Celem jest uniknięcie pracy na nieaktualnej gałęzi, brakujących zależnościach albo lokalnych plikach środowiskowych.

## Zasady

- Nie przenoś `node_modules`, `.next`, `.tmp` ani innych katalogów generowanych.
- Nie commituj i nie wysyłaj plików `.env.local`; przenieś je ręcznie z bezpiecznego miejsca albo odtwórz z dokumentacji środowiska.
- Przed zmianą urządzenia doprowadź repozytorium do czytelnego stanu: commit, stash albo świadoma lista plików roboczych.
- Na nowym urządzeniu zawsze uruchom testy i pełny check przed dalszą pracą.

## Stare urządzenie

Sprawdź aktualny branch i lokalne zmiany:

```powershell
git branch --show-current
git status --short
```

Jeśli są lokalne zmiany, zapisz je jako commit albo stash:

```powershell
git add .
git commit -m "chore: save frontend work before device handoff"
```

albo, gdy zmiany nie są jeszcze gotowe na commit:

```powershell
git stash push -u -m "frontend handoff"
```

Wypchnij aktualny branch:

```powershell
git push
```

Zanotuj dane lokalne, które nie powinny trafić do repozytorium:

- wartości z `.env.local`, szczególnie `PUBLIC_API_URL`, `INTERNAL_API_URL` i `NEXT_PUBLIC_APP_ORIGIN`,
- lokalną wersję Node.js,
- aktywny branch,
- niezatwierdzone założenia techniczne, jeśli nie trafiły do commita.

## Nowe urządzenie

Sklonuj repozytorium albo przejdź do istniejącej kopii i pobierz aktualny stan:

```powershell
git fetch --all --prune
git switch <nazwa-brancha>
git pull --ff-only
```

Włącz Corepack i aktywuj wersję pnpm z `package.json`:

```powershell
corepack enable
corepack prepare pnpm@10.11.1 --activate
```

Zainstaluj zależności bez zmiany lockfile'a:

```powershell
pnpm install --frozen-lockfile
```

Odtwórz `.env.local`. Minimalny lokalny zestaw powinien być zgodny z backendem i portem frontendu:

```dotenv
PUBLIC_API_URL=http://localhost:8000
INTERNAL_API_URL=http://localhost:8000
NEXT_PUBLIC_APP_ORIGIN=http://localhost:3001
```

Zweryfikuj projekt:

```powershell
pnpm test
pnpm check
```

Uruchom aplikację:

```powershell
pnpm dev
```

Frontend działa domyślnie na porcie `3001`.

## Po przeniesieniu stashy

Jeśli na starym urządzeniu użyto `git stash`, po pobraniu brancha na nowym urządzeniu sprawdź i przywróć stash:

```powershell
git stash list
git stash show --stat stash@{0}
git stash pop stash@{0}
```

Po przywróceniu zmian ponownie uruchom:

```powershell
pnpm test
pnpm check
```

## Szybki wariant codzienny

Gdy repozytorium jest już skonfigurowane na nowym urządzeniu, najczęściej wystarczy:

```powershell
git fetch --all --prune
git pull --ff-only
pnpm install --frozen-lockfile
pnpm test
pnpm check
pnpm dev
```
