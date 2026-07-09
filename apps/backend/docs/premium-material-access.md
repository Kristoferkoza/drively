# Dostęp premium do materiałów Strefy kierowcy

Drively Premium nie odblokowuje już automatycznie każdego płatnego materiału w Strefie kierowcy. Materiał musi być jawnie oznaczony flagą `is_premium_included`, żeby aktywny dostęp `premium.full_access` pozwalał zobaczyć pełną treść bez osobnego zakupu.

## Reguły dostępu

- materiał darmowy nie wymaga płatności,
- materiał płatny lub freemium bez `is_premium_included` wymaga osobnego uprawnienia materiałowego, np. po zakupie konkretnego materiału,
- materiał płatny lub freemium z `is_premium_included=true` jest dostępny zarówno po zakupie konkretnego materiału, jak i przy aktywnym Drively Premium,
- użytkownik bez dostępu widzi tylko preview z pola `excerpt`.

## Dane demo

Seed oznacza część płatnych i freemium materiałów jako dostępne w premium, a część zostawia jako materiały sprzedawane osobno. Dzięki temu na danych demonstracyjnych można pokazać trzy scenariusze:

1. materiał darmowy,
2. materiał dostępny w Drively Premium,
3. materiał wymagający osobnego zakupu mimo aktywnego premium.

## Utrzymanie

Flaga jest polem domenowym materiału, a nie kodem promocyjnym. Kod promocyjny nadaje konkretne uprawnienie użytkownikowi, natomiast `is_premium_included` opisuje stałą regułę katalogową materiału.
