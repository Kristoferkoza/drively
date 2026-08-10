const UUID_SHAPE =
    /^[0-9a-f]{8}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{12}$/i;

/**
 * Whether a school segment in a web address is the uuid spelling.
 *
 * The panel addresses a school by slug, and only by slug. The API accepts either
 * on purpose (`build_school_lookup`, L26-STD-03: mobile sends the uuid it already
 * stores), so a uuid used to load the page - just badly. It rendered with
 * "Wybierz szkołę" where the school name belongs, because the breadcrumb has the
 * slug to work with and nothing else. Owner's decision, 2026-08-08: that spelling
 * is not an address here.
 *
 * Its own module rather than living next to the route gate, because the gate is
 * `server-only` and a rule this small should be testable without a server.
 */
export const isSchoolUuidSpelling = (reference: string): boolean =>
    UUID_SHAPE.test(reference);
