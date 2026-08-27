"""Vehicle presentation helpers shared by school selectors, services and serializers."""


def get_vehicle_display_name(vehicle) -> str:
    """How a vehicle is named wherever a person picks or identifies one.

    Brand and model alone stop telling two cars apart the moment a school owns
    two of the same model (QA-WEB-069): two lessons at the same hour then read
    as the same car sitting in two places at once. The registration plate is
    what actually distinguishes them, so it travels with the name everywhere a
    person selects a vehicle or reads which one a lesson used, the same way
    `SchoolVehicle.__str__` already carries it. A vehicle with no recorded
    plate falls back to brand and model, same as before.
    """
    base = f"{vehicle.brand} {vehicle.model}"
    if vehicle.registration_number:
        return f"{base} · {vehicle.registration_number}"
    return base
