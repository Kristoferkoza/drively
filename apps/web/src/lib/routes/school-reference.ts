const UUID_SHAPE =
    /^[0-9a-f]{8}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{12}$/i;

// The panel addresses a school by slug, and only by slug. The API accepts
// either on purpose, since mobile sends the uuid it already stores, so a uuid
// used to load the page, just badly: the breadcrumb has only the slug to work
// with and rendered a placeholder where the school name belongs. Its own module
// rather than next to the `server-only` gate, so a rule this small is testable.
export const isSchoolUuidSpelling = (reference: string): boolean =>
    UUID_SHAPE.test(reference);
