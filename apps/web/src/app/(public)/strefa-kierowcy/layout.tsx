import type { ReactNode } from 'react';

import { NuqsAdapter } from 'nuqs/adapters/next/app';

/**
 * The filters and pagination of a public driver zone listing keep their state
 * in the address bar, and nuqs needs its adapter above them (L26-DZ-04).
 *
 * Scoped to this subtree rather than added to the whole `(public)` layout: the
 * school catalogue does not use nuqs there, and a provider mounted on every
 * public page to serve one of them is a cost paid by all of them.
 */
const PublicDriverZoneLayout = ({ children }: { children: ReactNode }) => (
    <NuqsAdapter>{children}</NuqsAdapter>
);

export default PublicDriverZoneLayout;
