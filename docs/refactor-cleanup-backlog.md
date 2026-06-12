# Backlog refactoru i porządków backendu

Ten plik zawiera wyłącznie otwarte backendowe prace porządkowe. Po pełnym zakończeniu punktu usuń go z listy w tym samym patchu. Gdy lista będzie pusta, usuń cały plik.

## Backend płatności

- [ ] Rozbić `apps/payments/admin_promotion_views/serializers.py` na mniejsze serializery kodów promocyjnych i redempcji albo przenieść je do pakietu `apps/payments/serializers/`.
- [ ] Uporządkować `apps/payments/entitlements.py`, jeśli zacznie rosnąć przy kolejnych typach dostępów; wydzielić wtedy granty, statusy dostępu i zapytania dostępowe.
- [ ] Uporządkować `apps/payments/urls.py` przez grupy URL-i użytkownika, admina, promocji i webhooków bez zmiany ścieżek API.
- [ ] Rozbić `tests/payments/test_complaints.py` na scenariusze tworzenia, anulowania, decyzji admina, powiadomień i zwrotów reklamacyjnych.
- [ ] Rozważyć dalsze rozbicie `tests/payments/test_checkout_promotions.py`, jeśli przy kolejnych funkcjach przekroczy zakres kodów rabatowych i bonusów.

## Backend Strefy kierowcy

- [ ] Rozbić `apps/driver_zone/serializers/posts.py` na mniejsze moduły dla kart listy, detalu, paywalla, metadanych materiału i stanu użytkownika.
- [ ] Rozbić `apps/driver_zone/serializers/moderation_submissions.py` na osobne serializery zgłoszeń materiałów, ofert pracy i odpowiedzi kolejki moderacji.
- [ ] Rozbić `apps/driver_zone/models.py` na pakiet modeli domenowych, analogicznie do `apps/payments/models/`.
- [ ] Przejrzeć `tests/driver_zone/test_moderation.py` i rozbić go na mniejsze scenariusze moderacji zgłoszeń, raportów i statystyk.
- [ ] Przejrzeć `tests/driver_zone/test_filters.py` i wydzielić osobno testy filtrów materiałów, aktualności prawnych, ofert pracy i sortowania.
- [ ] Przejrzeć `tests/driver_zone/test_user_actions.py` i rozdzielić zapisane materiały, ukończone materiały, oceny, zapisane oferty pracy i CTA.

## Seed demo

- [ ] Rozbić `apps/common/demo_seed/driver_zone_post_data/educational_materials.py` na pakiet tematyczny materiałów edukacyjnych.
- [ ] Uporządkować `apps/common/demo_seed/school_profiles.py`, dzieląc dane profili szkół od helperów/fabryk.
- [ ] Uporządkować `apps/schools/management/commands/seed_school_course_offers.py`, żeby dane ofert kursów nie były wymieszane z logiką komendy.
- [ ] Przejrzeć `apps/common/demo_seed/runner.py` i ograniczyć jego odpowiedzialność do orkiestracji seedowania.
- [ ] Rozbudować seed płatności o więcej wariantów statusów checkoutu, dokumentów sprzedaży, reklamacji, zwrotów, subskrypcji, payoutów i kodów promocyjnych.
- [ ] Rozbudować seed Strefy kierowcy o więcej materiałów premium, ofert pracy, aktualności prawnych, zgłoszeń do moderacji i stanów użytkownika.
