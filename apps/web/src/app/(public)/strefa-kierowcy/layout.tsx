import type { ReactNode } from 'react';

import { NuqsAdapter } from 'nuqs/adapters/next/app';

// Nuqs needs its adapter above the listings that keep state in the address bar.
// Scoped to this subtree rather than all of `(public)`: the school catalogue does
// not use nuqs, and a provider on every public page is a cost paid by all.
const PublicDriverZoneLayout = ({ children }: { children: ReactNode }) => (
    <NuqsAdapter>{children}</NuqsAdapter>
);

export default PublicDriverZoneLayout;
