import 'server-only';

import { headers } from 'next/headers';

// Every backend call from here opens its own socket, so without this header the
// backend counts one address for the whole site: `login` 10/min stops being ten
// attempts per person and becomes ten for everyone at once.
const CLIENT_ADDRESS_HEADER = 'x-forwarded-for';

/**
 * The address the backend counts this request against. Next fills the header from the
 * socket only when the client sent none, so the backend decides whether to trust it
 * (`docs/development/rate-limiting.md`). Null outside a request, as in a prerender.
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
