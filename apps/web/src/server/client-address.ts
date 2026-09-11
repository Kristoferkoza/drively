import 'server-only';

import { headers } from 'next/headers';

// Every backend call from here opens its own socket, so without this header the
// backend counts one address for the whole site: `login` 10/min stops being ten
// attempts per person and becomes ten for everyone at once.
const CLIENT_ADDRESS_HEADER = 'x-forwarded-for';

/**
 * The address the backend should count this request against.
 *
 * What arrives here is what Next put on the request, and Next fills the header
 * from the socket only when the client did not send one of its own
 * (`x-forwarded-for'] ??=` in `next/dist/server/base-server.js`). So the value
 * is trustworthy exactly as far as the proxy in front of this server makes it
 * trustworthy, which is why the backend decides separately whether to believe
 * it. See `DJANGO_NUM_PROXIES` and `docs/development/rate-limiting.md`.
 *
 * Null outside a request: a page being prerendered has no client to count.
 */
const getClientAddress = async (): Promise<string | null> => {
    try {
        return (await headers()).get(CLIENT_ADDRESS_HEADER);
    } catch {
        return null;
    }
};

/** The header pair to spread into an outgoing request, or nothing to spread. */
export const clientAddressHeader = async (): Promise<
    Record<string, string>
> => {
    const address = await getClientAddress();
    return address ? { [CLIENT_ADDRESS_HEADER]: address } : {};
};
