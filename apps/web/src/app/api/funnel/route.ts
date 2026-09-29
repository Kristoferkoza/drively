import { z } from 'zod';

import { FUNNEL_EVENTS } from '@/lib/funnel/track';
import { backendFetch } from '@/server';
import { schoolsApiPaths } from '@/server/api-paths/schools';
import { getRequestHeaders } from '@/server/headers';

// The browser cannot reach the backend (only `/media/*` is rewritten), and the shared
// `api` client answers 401 without calling it when nobody is signed in, while anonymous
// traffic is half of what this log counts. The body is dropped.

export const dynamic = 'force-dynamic';

const funnelEventSchema = z.object({
    eventType: z.enum(FUNNEL_EVENTS),
    sessionKey: z.string().min(8).max(64),
    schoolUuid: z.uuid().optional(),
    // One request per result page, capped at what a page can show.
    schoolUuids: z.array(z.uuid()).max(60).optional(),
    category: z.string().max(8).optional(),
});

export async function POST(request: Request) {
    const body: unknown = await request.json().catch(() => null);
    const parsed = funnelEventSchema.safeParse(body);

    // A malformed event is dropped rather than answered with a validation
    // report: nobody reads it, and measurement must not become a way to probe
    // the API.
    if (!parsed.success) return new Response(null, { status: 204 });

    const headers = await getRequestHeaders({ json: true });
    const response = await backendFetch(
        schoolsApiPaths.publicFunnelEvents.format(),
        {
            method: 'POST',
            headers: headers ?? {
                Accept: 'application/json',
                'Content-Type': 'application/json',
            },
            body: JSON.stringify(parsed.data),
            cache: 'no-store',
        },
    );

    return new Response(null, { status: response.ok ? 204 : 502 });
}
