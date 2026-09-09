const UUID_SHAPE =
    /^[0-9a-f]{8}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{12}$/i;

// The panel addresses a school by slug only. The API accepts either, since mobile
// sends the uuid it stores, so a uuid loaded the page badly: the breadcrumb had
// only the slug and rendered a placeholder where the school name belongs.
export const isSchoolUuidSpelling = (reference: string): boolean =>
    UUID_SHAPE.test(reference);
