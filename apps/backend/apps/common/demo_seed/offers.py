def get_active_service_addon_selections(offer, *, limit: int) -> list[dict[str, int | str]]:
    services = (
        offer.school.services.filter(
            is_active=True,
            available_as_course_addon=True,
        )
        .prefetch_related("categories")
        .order_by("sort_order", "name")
    )
    selected = []
    for service in services:
        category_codes = {category.code for category in service.categories.all()}
        if category_codes and offer.category.code not in category_codes:
            continue
        quantity = service.min_quantity
        unit_price = service.get_unit_price_for_quantity(quantity, purchase_context="COURSE_ADDON")
        selected.append(
            {
                "uuid": str(service.uuid),
                "sourceType": "school_service",
                "name": service.name,
                "serviceType": service.service_type,
                "fulfillmentType": service.fulfillment_type,
                "quantity": quantity,
                "unitLabel": service.unit_label,
                "unitPrice": unit_price,
                "totalPrice": unit_price * quantity,
                "purchaseContext": "COURSE_ADDON",
            }
        )
        if len(selected) >= limit:
            break
    return selected
