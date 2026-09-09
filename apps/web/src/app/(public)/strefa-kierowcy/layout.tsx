import type { ReactNode } from 'react';

import { NuqsAdapter } from 'nuqs/adapters/next/app';

// The filters and pagination of a public listing keep their state in the
// address bar, and nuqs needs its adapter above them. Scoped to this subtree
// rather than the whole `(public)` layout: the school catalogue does not use
// nuqs, and a provider mounted on every public page is a cost paid by all.
const PublicDriverZoneLayout = ({ children }: { children: ReactNode }) => (
    <NuqsAdapter>{children}</NuqsAdapter>
);

export default PublicDriverZoneLayout;
