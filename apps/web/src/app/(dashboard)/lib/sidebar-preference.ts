import { BRAND_SLUG } from '@/lib/brand';

// Shared by the client (writes it on toggle) and the dashboard layout (reads it
// on the server, so a collapsed rail renders collapsed instead of flashing open
// on every navigation).
export const SIDEBAR_COLLAPSED_COOKIE = `${BRAND_SLUG}_sidebar_collapsed`;
