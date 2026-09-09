import { NuqsAdapter } from 'nuqs/adapters/next/app';

import { PublicSiteShell, publicNavItems } from '@/components/public-site';

/** Without the adapter every page mounting a `useQueryState` throws at render, which no gate catches. */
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
