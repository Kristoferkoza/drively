# Administracyjne API katalogu i rozliczeń płatności

Ten dokument opisuje backendowe endpointy operacyjne dla staffu Drively. Widoki są przeznaczone pod przyszły panel administracyjny płatności i mają uzupełniać Django Admin o stabilny kontrakt API.

Wszystkie endpointy wymagają `is_staff`.

## Katalog produktów i cen

```text
GET /api/v1/payments/admin/products/
POST /api/v1/payments/admin/products/
GET /api/v1/payments/admin/products/<uuid>/
PATCH /api/v1/payments/admin/products/<uuid>/

GET /api/v1/payments/admin/prices/
POST /api/v1/payments/admin/prices/
GET /api/v1/payments/admin/prices/<uuid>/
PATCH /api/v1/payments/admin/prices/<uuid>/
```

Listy obsługują parametr `limit` z limitem bezpieczeństwa oraz podstawowe filtry po kodzie, typie produktu, trybie dostępu, okresie rozliczeniowym i aktywności.

Kody produktów, cen i polityk są normalizowane do małych liter. Endpointy nie usuwają obiektów historycznych; wyłączenie produktu, ceny albo polityki odbywa się przez `isActive=false`, żeby nie naruszać historii checkoutów.

## Polityki prowizji i opłat operatora

```text
GET /api/v1/payments/admin/commission-policies/
POST /api/v1/payments/admin/commission-policies/
GET /api/v1/payments/admin/commission-policies/<uuid>/
PATCH /api/v1/payments/admin/commission-policies/<uuid>/

GET /api/v1/payments/admin/provider-fee-policies/
POST /api/v1/payments/admin/provider-fee-policies/
GET /api/v1/payments/admin/provider-fee-policies/<uuid>/
PATCH /api/v1/payments/admin/provider-fee-policies/<uuid>/
```

Polityki można filtrować po kodzie, typie produktu, typie źródła, providerze i aktywności. Zmiana polityki nie przelicza historycznych checkoutów, bo checkout zapisuje snapshot prowizji i opłaty operatora w momencie utworzenia płatności.

## Konta sprzedających i providerowe payouty

```text
GET /api/v1/payments/admin/seller-accounts/
POST /api/v1/payments/admin/seller-accounts/
GET /api/v1/payments/admin/seller-accounts/<uuid>/
PATCH /api/v1/payments/admin/seller-accounts/<uuid>/

GET /api/v1/payments/admin/payouts/
POST /api/v1/payments/admin/payouts/
GET /api/v1/payments/admin/payouts/<uuid>/
PATCH /api/v1/payments/admin/payouts/<uuid>/
```

`PaymentPayout` nadal jest snapshotem rozliczenia operatora, a nie dyspozycją przelewu z rachunku Drively. Model pozostaje zgodny z założeniem, że środki szkół jazdy i autorów są rozliczane po stronie operatora płatności, a Drively utrzymuje lokalny zapis do raportów, supportu i paneli finansowych.

Endpoint tworzenia payoutu wymaga `sellerAccountUuid`, `periodStart` i `periodEnd`. Backend pilnuje, żeby koniec okresu nie był wcześniejszy niż początek.
