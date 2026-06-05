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
        + cos(origin_latitude_rad)
        * cos(school_latitude_rad)
        * sin(longitude_delta / 2) ** 2
    )
    haversine = min(1, max(0, haversine))
    central_angle = 2 * atan2(sqrt(haversine), sqrt(1 - haversine))
    return earth_radius_km * central_angle


def apply_location_filter(schools, location_filter):
    if location_filter is None:
        return list(schools)

    schools_with_location = schools.exclude(latitude__isnull=True).exclude(
        longitude__isnull=True,
    )
    items = []
    for school in schools_with_location:
        distance_km = calculate_distance_km(
            location_filter.latitude,
            location_filter.longitude,
            school,
        )
        if distance_km is None:
            continue
        if (
            location_filter.radius_km is not None
            and distance_km > location_filter.radius_km
        ):
            continue
        school.distance_km = distance_km
        items.append(school)

    return items
