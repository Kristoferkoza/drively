"""Vehicle presentation helpers shared by school selectors, services and serializers."""


def get_vehicle_display_name(vehicle) -> str:
    """How a vehicle is named wherever a person picks or identifies one: with the plate,
    because two cars of one model otherwise share a name. Without a plate, brand and
    model alone.
    """
    base = f"{vehicle.brand} {vehicle.model}"
    if vehicle.registration_number:
        return f"{base} · {vehicle.registration_number}"
    return base


def normalize_registration_number(value: str) -> str:
    """One spelling per plate, capitals and single spaces, so the form and the fleet import meet."""
    return " ".join(value.upper().split())
