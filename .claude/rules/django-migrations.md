---
paths:
  - "apps/backend/**/models/**"
  - "apps/backend/**/models.py"
  - "apps/backend/**/migrations/**"
---
# Migracje Django

- Nigdy nie edytuj migracji, która mogła zostać zastosowana poza Twoim
  środowiskiem; twórz migrację następczą.
- Po każdej zmianie modelu sprawdź spójność stanu:
  `python manage.py makemigrations --check --dry-run` (w kontenerze przez
  wrapper backendowy). Rozjazd modelu i migracji to błąd blokujący PR.
- Konflikt numeracji (dwie migracje o tym samym numerze na różnych branchach)
  rozwiązuj przez `makemigrations --merge` po świadomej analizie, nie przez
  ręczną zmianę numerów.
- Migracja danych (RunPython) wymaga: planu wstecznego (reverse), operowania na
  `apps.get_model`, braku importów modeli aplikacji i testu na reprezentatywnych
  danych.
- Uruchomienie migracji na bazie aplikacji wymaga jawnej interaktywnej zgody
  człowieka; w sesjach nocnych jest zabronione. Testowe bazy pytest wykonują
  migracje automatycznie i to jest dozwolone.
- Destrukcyjne operacje (usunięcie kolumny/tabeli, `migrate ... zero`, flush)
  wymagają decyzji człowieka i audytowanej ścieżki.
