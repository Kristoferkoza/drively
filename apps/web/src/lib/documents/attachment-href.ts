import { webApiRoutes } from '@/lib/routes';
import { schoolsApiPaths } from '@/server/api-paths/schools';

/** Anchored on purpose: this reaches a server fetch, so a loose pattern would be request forgery. */
const ALLOWED_ATTACHMENT_PATHS = [
    /^\/api\/v1\/schools\/memberships\/[a-z0-9-]{1,120}\/documents\/[0-9a-f-]{36}\/attachments\/[0-9a-f-]{36}\/$/i,
    /^\/api\/v1\/schools\/my-courses\/[0-9a-f-]{36}\/documents\/[0-9a-f-]{36}\/attachments\/[0-9a-f-]{36}\/$/i,
];

const PROXY_PREFIX = webApiRoutes.documentAttachments.format();
const API_PREFIX = schoolsApiPaths.attachmentsRoot.format();

export const isAllowedAttachmentPath = (path: string): boolean =>
    ALLOWED_ATTACHMENT_PATHS.some((shape) => shape.test(path));

// A scan is served only by an endpoint that checks permission and wants a bearer
// token, which the browser cannot add from an httpOnly cookie, so the link points
// at our own route handler. Null for anything else, and the caller drops the link.
export const attachmentHref = (apiPath: string): string | null => {
    if (!isAllowedAttachmentPath(apiPath)) return null;
    // No trailing slash: Next answers a route handler address ending in one with
    // a 308 to the version without, so keeping it costs every click a needless
    // round trip. The handler puts it back when rebuilding the API address.
    const withoutTrailingSlash = apiPath
        .slice(API_PREFIX.length)
        .replace(/\/$/, '');
    return `${PROXY_PREFIX}/${withoutTrailingSlash}`;
};

/** The reverse, used by the route handler to rebuild the address it may call. */
export const attachmentApiPath = (segments: string[]): string | null => {
    const path = `${API_PREFIX}${segments.join('/')}/`;
    return isAllowedAttachmentPath(path) ? path : null;
};
