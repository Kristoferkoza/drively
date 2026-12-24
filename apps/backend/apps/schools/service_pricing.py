from __future__ import annotations

from typing import Any

from apps.common.column_ceilings import INTEGER_CEILING

MAX_SERVICE_QUANTITY = 100
# The order total is one integer column, so the dearest unit still fits it at the largest quantity.
MAX_SERVICE_UNIT_PRICE = INTEGER_CEILING // MAX_SERVICE_QUANTITY


def normalize_school_service_discount_rules(
    discount_rules: Any,
    max_quantity: int,
) -> tuple[list[dict[str, int]], str]:
    if not isinstance(discount_rules, list):
        return [], "Reguły rabatowe muszą być listą."

    normalized_rules = []
    min_quantities = set()
    for rule in discount_rules:
        if not isinstance(rule, dict):
            return [], "Każda reguła rabatowa musi być obiektem."

        min_quantity = rule.get("minQuantity")
        unit_price = rule.get("unitPrice")
        if not isinstance(min_quantity, int) or min_quantity < 1:
            return [], "Reguła musi zawierać dodatnie minQuantity."
        if min_quantity > max_quantity:
            return [], "minQuantity nie może przekraczać maxQuantity."
        if min_quantity in min_quantities:
            return [], "Progi minQuantity muszą być unikalne."
        if not isinstance(unit_price, int) or unit_price <= 0:
            return [], "Reguła musi zawierać dodatnie unitPrice."
        if unit_price > MAX_SERVICE_UNIT_PRICE:
            return [], f"unitPrice nie może przekraczać {MAX_SERVICE_UNIT_PRICE}."

        min_quantities.add(min_quantity)
        normalized_rules.append(
            {
                "minQuantity": min_quantity,
                "unitPrice": unit_price,
            }
        )

    return sorted(normalized_rules, key=lambda rule: rule["minQuantity"]), ""
