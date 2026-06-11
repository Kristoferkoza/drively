# Administracyjne akcje płatnicze

Ten dokument opisuje staffowe akcje operacyjne dostępne w centralnym module płatności. Akcje są przeznaczone dla supportu i administracji Drively, dlatego endpointy wymagają uprawnień `is_staff`.

## Ręczne rozstrzygnięcie checkoutu

Endpoint:

```text
POST /api/v1/payments/admin/checkout-sessions/<uuid>/resolve/
```

Payload:

```json
{
  "targetStatus": "SUCCEEDED",
  "reason": "Potwierdzono przelew poza bramką płatności."
}
```

Obsługiwane statusy docelowe:

- `SUCCEEDED` - ręczne oznaczenie checkoutu jako opłaconego; backend aktualizuje transakcję, zamówienie, nadaje uprawnienia, realizuje bonusy promocyjne i wysyła powiadomienie statusowe,
- `FAILED` - ręczne oznaczenie płatności jako odrzuconej,
- `CANCELLED` - ręczne oznaczenie płatności jako anulowanej,
- `EXPIRED` - ręczne oznaczenie płatności jako wygasłej.

Ręczne rozstrzygnięcie jest dostępne tylko dla checkoutów, które nie mają jeszcze statusu końcowego. Każda akcja wymaga powodu, zapisuje metadane `manualResolution`, aktualizuje ostatnią transakcję i tworzy `PaymentProviderEvent` z providerem `MANUAL`.

## Ręczny demo-zwrot

Endpoint:

```text
POST /api/v1/payments/admin/checkout-sessions/<uuid>/refunds/
```

Payload:

```json
{
  "amount": 500,
  "reason": "Ręczny częściowy zwrot po decyzji supportu."
}
```

Pole `amount` jest opcjonalne. Jeśli nie zostanie podane, backend zwróci całą dostępną kwotę checkoutu. Zwrot można utworzyć tylko dla opłaconego checkoutu i tylko w limicie kwoty, która nie została jeszcze zwrócona. Utworzony zwrot korzysta z tego samego demo-mechanizmu co reklamacje zwrotowe: zapisuje `PaymentRefund`, zdarzenia `REFUND_CREATED` i `REFUND_SUCCEEDED`, aktualizuje status zamówienia, cofa dostęp przy pełnym zwrocie i wysyła powiadomienie o zwrocie.

Te endpointy są narzędziem developersko-operacyjnym do czasu podłączenia realnego operatora płatności. Nie powinny zastępować docelowej integracji z API PSP, ale porządkują ręczne przypadki supportowe i demo.
