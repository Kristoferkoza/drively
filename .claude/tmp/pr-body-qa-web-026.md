## Co i dlaczego

`QA-WEB-026` (`docs/qa/znaleziska.md`): pole „Kwota (zł)" na formularzu „Dodaj
ratę" (karta kursanta → Formalności → Raty i wpłaty) odrzucało poprawną kwotę
wpisaną z polskim separatorem tysięcy, czyli spacją (`1 200`), komunikatem
„Kwota raty musi być większa od zera." Komunikat mówił nieprawdę: 1200 jest
większe od zera, problem był w tym, że `Number('1 200')` daje `NaN`, a
`NaN > 0` jest fałszem, więc walidacja wpadała w tę samą gałąź co realne
zero i liczby ujemne. Biuro wpisujące kwotę tak, jak wygląda ona na papierze,
dostawało odmowę bez wyjaśnienia.

## Co konkretnie zmienia ten PR

- `installmentSchemas.ts`: nowa funkcja `normalizeAmountInput()` zdejmuje ze
  stringa separator tysięcy (spację zwykłą, twardą ` ` i wąską
  niełamliwą ` `) i zamienia przecinek na kropkę, tak samo jak
  dotychczas robiła to sama zamiana przecinka. Używają jej teraz obie
  warstwy: schemat formularza po stronie klienta (`courseInstallmentFormSchema`)
  i schemat akcji serwerowej (`courseInstallmentCreateSchema`), więc `1 200`
  zapisuje ratę na 1200 zł zamiast wpadać w błędną gałąź walidacji.
- Dodatkowa, osobna reguła w schemacie klienta rozróżnia teraz „to nie jest
  liczba" od „to jest liczba, ale nie większa od zera": tekst w rodzaju
  `sto` dostaje komunikat „Wpisz samą liczbę, np. 1200.", a `0`/`-100`
  zostają przy dotychczasowym, poprawnym komunikacie o kwocie większej od
  zera.
- `actions.ts`: usunięta zdublowana, niepełna normalizacja
  (`.replace(',', '.')`) w akcji `addStudentInstallment`, bo tę robotę
  wykonuje teraz w całości schemat `courseInstallmentCreateSchema`.
- Nowy test `installment-schemas.test.ts` pokrywa wszystkie przypadki z
  dowodu karty (spacja zwykła/twarda/wąska niełamliwa, tekst, zero, liczba
  ujemna, grosze przecinkiem i kropką) po obu warstwach schematu.

Backend (`apps/backend/apps/schools/services/installments.py`) nie wymagał
zmiany: otrzymuje już poprawnie sparsowaną liczbę całkowitą, problem był
wyłącznie w parsowaniu stringa po stronie weba, zanim żądanie w ogóle
wyruszyło.

## Dowody weryfikacji

- `pnpm nx test web` (pełny pakiet, 1161/1161 zielone, w tym nowy plik
  `installment-schemas.test.ts` z obu grupami `describe`).
- `pnpm nx check web`: `typecheck` i `lint --max-warnings=0` zielone.
  `format:check` (prettier) zgłasza istniejący wcześniej problem w
  `tests/schools/lessons/lesson-action-errors.test.ts`, pliku niezwiązanym z
  tą kartą i niezmienionym w tym PR-ze (potwierdzone: ten sam plik na
  `origin/main` też nie przechodzi `prettier --check`), więc pozostawiony
  poza zakresem tej karty.
- Weryfikacja przeglądarkowa nie była w tym środowisku możliwa: Turbopack
  (`next dev`/`next build`) nie działa przez junction `node_modules` w
  izolowanym worktree, a kontener backendu wymaga zgody człowieka na
  uruchomienie. Zamiast tego zmiana jest w całości pokryta testami
  jednostkowymi czystej logiki parsowania (obie warstwy schematu) plus
  statyczne prześledzenie: pole w komponencie
  (`StudentInstallmentForm.tsx`) nie zmienia się, zmienia się wyłącznie to,
  co obie warstwy walidacji robią z tym samym stringiem wejściowym.
- Ręczny przegląd bezpieczeństwa (bez dyspozycji `drively-security-reviewer`,
  bo diff nie dotyka autoryzacji, zasięgu szkoły ani realnej bramki
  płatności): zmiana dotyczy wyłącznie parsowania stringa na liczbę w polu,
  które i tak trafia do tego samego, niezmienionego wywołania
  `addSchoolStudentInstallment(schoolSlug, courseUuid, { amount, dueOn,
  note })`. Pola `schoolSlug` i `courseUuid` mają niezmienioną walidację
  (`z.string().min(1)`), autoryzacja i przypisanie do szkoły dzieją się jak
  dotychczas w backendowym `add_installment()` przez istniejący,
  niezmieniony `enrollment`. To nie jest bramka płatności: to samo pole,
  które i tak wcześniej akceptowało `1200`, teraz akceptuje też `1 200` jako
  tę samą liczbę.
