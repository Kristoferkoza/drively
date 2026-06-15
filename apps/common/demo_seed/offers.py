def get_active_extra_selections(offer, *, limit: int) -> list[dict[str, int | str]]:
    return [
        {
            "uuid": str(extra.uuid),
            "name": extra.name,
            "quantity": extra.min_quantity,
            "unitLabel": extra.unit_label,
            "unitPrice": extra.get_unit_price_for_quantity(extra.min_quantity),
            "totalPrice": extra.calculate_total_price(extra.min_quantity),
        }
        for extra in offer.extras.filter(is_active=True).order_by("name")[:limit]
    ]
