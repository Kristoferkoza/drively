from math import atan2, cos, radians, sin, sqrt


def calculate_distance_km(origin_latitude, origin_longitude, school):
    if not school.has_location:
        return None

    earth_radius_km = 6371
    school_latitude = float(school.latitude)
    school_longitude = float(school.longitude)
    latitude_delta = radians(school_latitude - origin_latitude)
    longitude_delta = radians(school_longitude - origin_longitude)
    origin_latitude_rad = radians(origin_latitude)
    school_latitude_rad = radians(school_latitude)

    haversine = (
        sin(latitude_delta / 2) ** 2
        + cos(origin_latitude_rad) * cos(school_latitude_rad) * sin(longitude_delta / 2) ** 2
    )
    haversine = min(1, max(0, haversine))
    central_angle = 2 * atan2(sqrt(haversine), sqrt(1 - haversine))
    return earth_radius_km * central_angle


def annotate_distances(schools, location_filter):
    """Measures every school against the reference point, dropping nothing.

    A district is a **point of reference, not a filter** (G3, 2026-07-21). So a
    school the school owner never geocoded still belongs in the results with an
    unknown distance - excluding it would hide a real school because of missing
    metadata the learner cannot see and did not ask about.
    """
    items = list(schools)
    for school in items:
        school.distance_km = calculate_distance_km(
            location_filter.latitude,
            location_filter.longitude,
            school,
        )
    return items


def apply_location_filter(schools, location_filter):
    """Schools measured against the reference point, and whether the radius was
    widened to avoid an empty list.

    Returns ``(items, widened)``.

    Without a radius nothing is filtered: the point only orders the results.
    With a radius the schools outside it are dropped - unless that would empty a
    list that had something in it, in which case the radius is ignored and
    ``widened`` says so. An empty page in a city that demonstrably has schools
    reads as "no schools here", which is the one thing the search must never say
    when it is false; a radius is the learner's hint about convenience, not a
    claim about supply.
    """
    if location_filter is None:
        return list(schools), False

    items = annotate_distances(schools, location_filter)
    if location_filter.radius_km is None:
        return items, False

    inside = [
        school
        for school in items
        if school.distance_km is not None and school.distance_km <= location_filter.radius_km
    ]
    if inside:
        return inside, False

    return items, bool(items)
