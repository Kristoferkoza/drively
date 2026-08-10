/**
 * The two API addresses a document scan may live at, and nothing else.
 *
 * Anchored on purpose. This value ends up in a fetch on the server, so a loose
 * pattern here would be a request forgery: anything that is not one of these two
 * shapes must not reach the backend at all.
 */
const ALLOWED_ATTACHMENT_PATHS = [
    /^\/api\/v1\/schools\/memberships\/[a-z0-9-]{1,120}\/documents\/[0-9a-f-]{36}\/attachments\/[0-9a-f-]{36}\/$/i,
    /^\/api\/v1\/schools\/my-courses\/[0-9a-f-]{36}\/documents\/[0-9a-f-]{36}\/attachments\/[0-9a-f-]{36}\/$/i,
];

export const PROXY_PREFIX = '/api/dokumenty';
const API_PREFIX = '/api/v1/schools';

export const isAllowedAttachmentPath = (path: string): boolean =>
    ALLOWED_ATTACHMENT_PATHS.some((shape) => shape.test(path));

/**
 * Turns the API's own address for a scan into one the browser may follow.
 *
 * A scan is no longer served from `/media/`, so the only way to it is an endpoint
 * that checks the caller's permission - and that endpoint wants a bearer token,
 * which the browser cannot add because the web keeps it in an httpOnly cookie.
 * So the link points at our own route handler, which holds the cookie and does
 * the asking.
 *
 * Returns null for anything that is not one of the two known shapes, and the
 * caller then renders the filename without a link. Better a name with no link
 * than a link somewhere unintended.
 */
export const attachmentHref = (apiPath: string): string | null => {
    if (!isAllowedAttachmentPath(apiPath)) return null;
    // No trailing slash: Next answers a route handler address ending in one with
    // a 308 to the version without, so keeping it costs every click a needless
    // round trip. The handler puts it back when rebuilding the API address.
    const withoutTrailingSlash = apiPath
        .slice(API_PREFIX.length)
        .replace(/\/$/, '');
    return `${PROXY_PREFIX}${withoutTrailingSlash}`;
};

/** The reverse, used by the route handler to rebuild the address it may call. */
export const attachmentApiPath = (segments: string[]): string | null => {
    const path = `${API_PREFIX}/${segments.join('/')}/`;
    return isAllowedAttachmentPath(path) ? path : null;
};
