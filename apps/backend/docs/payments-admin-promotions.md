# Administracja kodami promocyjnymi płatności

Administracyjne endpointy promocji są przeznaczone dla staffu Drively. Dają kontrakt pod panel operacyjny bez udostępniania użytkownikom możliwości edycji kampanii.

## Endpointy

```text
GET /api/v1/payments/admin/promotion-codes/
POST /api/v1/payments/admin/promotion-codes/
GET /api/v1/payments/admin/promotion-codes/<uuid>/
PATCH /api/v1/payments/admin/promotion-codes/<uuid>/
GET /api/v1/payments/admin/promotion-redemptions/
```

Lista kodów obsługuje filtry `code`, `isActive`, `discountType`, `productType`, `sourceType` i `limit`. Odpowiedź zawiera podstawowe liczniki realizacji: zastosowane, zrealizowane i anulowane użycia.

Lista realizacji obsługuje filtry `promotionCode`, `status`, `userEmail` i `limit`. Dzięki temu support może sprawdzić, czy użytkownik faktycznie zrealizował kod, czy tylko zarezerwował go w oczekującym checkoutcie.

## Tworzenie kodu

Przykładowy payload:

```json
{
  "code": "SUMMER-20",
  "name": "Letni rabat na teorię",
  "discountType": "PERCENTAGE",
  "discountPercent": "20.00",
  "maxRedemptions": 100,
  "maxRedemptionsPerUser": 1,
  "appliesToProductCode": "theory-access"
}
```

Kod jest normalizowany do wielkich liter. Po utworzeniu nie można zmienić wartości `code`; edycja służy do aktualizacji kampanii, limitów, zakresu obowiązywania albo dezaktywacji przez `isActive=false`.

Endpointy nie wykonują masowych importów ani automatycznego generowania paczek kodów. Ten zakres zostaje do osobnego etapu, gdy powstanie docelowy panel administracyjny promocji.
