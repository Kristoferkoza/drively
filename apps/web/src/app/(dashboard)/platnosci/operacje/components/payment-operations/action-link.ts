import { resolveBackendUrl } from '@/lib/media-url';

const BACKEND_ADMIN_PREFIX = '/admin/';

// The Django admin lives on the backend's origin; handed to the web router it
// is a web path that does not exist and answers 404.
export const getPaymentOperationsActionLink = (
    actionUrl: string,
): { href: string; external: boolean } =>
    actionUrl.startsWith(BACKEND_ADMIN_PREFIX)
        ? { href: resolveBackendUrl(actionUrl), external: true }
        : { href: actionUrl, external: false };
