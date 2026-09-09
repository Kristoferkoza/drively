export interface GeocodingAddress {
    street?: string | null;
    postalCode?: string | null;
    city?: string | null;
}

// Both of these make Nominatim return nothing for an address that plainly exists:
// the street-type prefix, because OSM stores the name without it, and the flat
// number, because the building is the smallest thing mapped.
const STREET_PREFIX =
    /^(?:ul|ulica|al|aleja|alei|pl|plac|os|osiedle|rondo)\.?\s+/i;
const FLAT_SUFFIX = /[\s,]*(?:lok\.?|lokal|m\.?|mieszkanie)\s*\d+[a-z]?\s*$/i;

const normalizeStreet = (street: string) =>
    street.trim().replace(STREET_PREFIX, '').replace(FLAT_SUFFIX, '').trim();

/** Empty when there is nothing worth asking, so the caller can refuse before spending a request. */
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
