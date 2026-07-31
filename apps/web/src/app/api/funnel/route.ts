import { z } from 'zod';

import { FUNNEL_EVENTS } from '@/lib/funnel/track';
import { api } from '@/server/api';

/**
 * Same-origin entry point for funnel events (L26-FUNNEL-01).
 *
 * The browser cannot call the backend directly here: only `/media/*` is
 * rewritten, so `/api/v1/...` would resolve against the web origin and 404.
 * Going through a route handler also means the request carries the signed-in
 * user's token, which is what lets the backend tell public traffic from
 * authenticated without the client claiming anything.
 *
 * The response body is dropped on purpose. The client fires and forgets, so
 * there is nothing to hand back except the status.
 */

export const dynamic = 'force-dynamic';

const funnelEventSchema = z.object({
    eventType: z.enum(FUNNEL_EVENTS),
    sessionKey: z.string().min(8).max(64),
    schoolUuid: z.uuid().optional(),
    category: z.string().max(8).optional(),
});

export async function POST(request: Request) {
    const body = await request.json().catch(() => null);
    const parsed = funnelEventSchema.safeParse(body);

    // A malformed event is dropped rather than answered with a validation
    // report: nobody reads it, and measurement must not become a way to probe
    // the API.
    if (!parsed.success) return new Response(null, { status: 204 });

    const response = await api.post(
        '/api/v1/schools/public/funnel-events/',
        parsed.data,
    );

    return new Response(null, { status: response.ok ? 204 : 502 });
}
