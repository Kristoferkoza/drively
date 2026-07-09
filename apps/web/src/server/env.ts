import 'server-only';

import { unstable_noStore as noStore } from 'next/cache';

export function getInternalApiUrl(): string {
    // https://github.com/vercel/next.js/discussions/44628#discussioncomment-7040424
    noStore();
    return process.env.INTERNAL_API_URL || '';
}

export function getPublicApiUrl(): string {
    // https://github.com/vercel/next.js/discussions/44628#discussioncomment-7040424
    noStore();
    return process.env.PUBLIC_API_URL || '';
}
