import { NuqsAdapter } from 'nuqs/adapters/next/app';

import { PublicSiteShell, publicNavItems } from '@/components/public-site';

/**
 * The adapter is here for the same reason the dashboard has one: the school
 * search keeps its filters in the address bar, and now it runs on this tree
 * too. Without it every page mounting a `useQueryState` throws at render, which
 * no type, lint or build gate catches - only opening the page does.
 */
const PublicLayout = ({
    children,
}: Readonly<{ children: React.ReactNode }>) => {
    return (
        <NuqsAdapter>
            <PublicSiteShell
                variant="public"
                items={publicNavItems}
                navLabel="Nawigacja publiczna"
                contentClassName="mx-auto w-full max-w-7xl px-4 py-8 sm:px-10 lg:px-16"
            >
                {children}
            </PublicSiteShell>
        </NuqsAdapter>
    );
};

export default PublicLayout;
