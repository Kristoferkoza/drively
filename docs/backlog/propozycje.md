# Propozycje z analiz

Znaleziska sesji analiz (`drively-analysis-turn`) czekające na decyzję
właściciela. To nie jest lista zadań: pętla realizacji i selektor czytają
wyłącznie `zadania.md`, więc nic stąd nie zostanie zrobione bez decyzji.

- **Przyjęta** propozycja trafia do `zadania.md` z prawdziwym ID, w miejscu
  wynikającym z priorytetu, i znika stąd.
- **Odrzucona** znika z „Do decyzji” i zostawia jedną linię w „Odrzucone”, żeby
  analizy nie zgłaszały jej ponownie.
- Sesja analiz tylko dopisuje wiersze do „Do decyzji”. Wszystko inne w tym
  pliku zmienia właściciel.

`Rodzaj`: `duplikat` (ten sam kod lub wzorzec w kilku miejscach), `usterka`
(błąd w tym, co zmergowała pętla), `izolacja` (zakres szkoły, RLS, uprawnienia),
`higiena` (martwy kod, brak testów, dokumentacja rozjechana z kodem),
`zależność` (blokująca podatność w paczce, której naprawa wymaga instalacji).
`Prefiks` to propozycja prefiksu ID w kolejce.

## Do decyzji

| Nr | Rodzaj | Znalezisko i proponowane kryterium | Dowód | Prefiks | Data |
|---|---|---|---|---|---|

## Odrzucone

Jedna linia na pozycję: objaw i powód odrzucenia.
