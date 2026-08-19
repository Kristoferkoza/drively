# Domena: jak metoda się dopasowuje

Domenę wskazuje człowiek albo zadanie; bez wskazania bierz tę, dla której
`node scripts/claude/audit-coverage.mjs --next --json` zwraca stan `[!]`
najdłużej (najbardziej przedawnione idzie pierwsze).

Dla `funkcjonalne-web` i `funkcjonalne-mobile`: reszta `SKILL.md` stosuje się
bez zmian, tak samo metoda narracyjna z `docs/qa/README.md` (§1–§8).

Dla `design`: pomiń §2 (narracje) i §3 (dziesięć praw). Zamiast tego przejdź
rubrykę z `docs/qa/README.md`, sekcja „Design: rubryka reguł", na każdej
trasie z `Zasięgu` wybranego wiersza `pokrycie.md`. Kandydat na znalezisko
niesie numer złamanej reguły (np. `[B5]`) zamiast tagu prawa `O1`–`O10`.

Dla domen research-driven (`prawo`, `sklepy-mobilne`, `seo` gdy dotyczy
wytycznych zewnętrznych): zamiast narracji, zbierz aktualne źródło (akt
prawny, wytyczna sklepu) z datą dostępu, porównaj z żywym kodem/treścią
produktu, zastosuj metodę adwersarza z `../backlog/analiza-rynku-2026.md`
(druga, niezależna próba obalić twierdzenie przed wpisem do ledgera).

Dla domen threshold-driven (`wydajnosc`, `higiena-zaleznosci`,
`wiarygodnosc-testow`): uruchom pomiar/narzędzie (Lighthouse, `pnpm audit`,
`pytest --collect-only` dla podejrzanych mocków), porównaj z progiem z
`docs/qa/README.md`, sekcja „Domeny".

We wszystkich przypadkach: cztery klasy (§4), próg dowodu i falsyfikacja (§6)
obowiązują bez zmian. Bramki dopasuj do typu dowodu (np. F5 „odtwórz na API"
nie ma odpowiednika dla `prawo`, pomiń ją, zaznacz w karcie „bramka nie
dotyczy tej domeny", nie pomijaj cichym brakiem wzmianki).
