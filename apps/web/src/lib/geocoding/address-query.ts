export interface GeocodingAddress {
    street?: string | null;
    postalCode?: string | null;
    city?: string | null;
}

// Nominatim matches a street it can find in OpenStreetMap, and both of these
// make it return nothing at all for an address that plainly exists: the
// street-type prefix, because OSM stores the name without it, and the flat or
// suite number, because the building is the smallest thing mapped.
const STREET_PREFIX =
    /^(?:ul|ulica|al|aleja|alei|pl|plac|os|osiedle|rondo)\.?\s+/i;
const FLAT_SUFFIX = /[\s,]*(?:lok\.?|lokal|m\.?|mieszkanie)\s*\d+[a-z]?\s*$/i;

const normalizeStreet = (street: string) =>
    street.trim().replace(STREET_PREFIX, '').replace(FLAT_SUFFIX, '').trim();

/**
 * Turns the address a school typed into a query a geocoder can answer.
 *
 * Returns an empty string when there is nothing worth asking about, so the
 * caller can refuse before spending a request.
 */
export const buildGeocodingQuery = ({
    street,
    postalCode,
    city,
}: GeocodingAddress): string => {
    const parts = [
        street ? normalizeStreet(street) : '',
        postalCode?.trim() ?? '',
        city?.trim() ?? '',
    ].filter(Boolean);

    return parts.join(', ');
};
