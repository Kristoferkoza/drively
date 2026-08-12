import { PublicSiteShell, publicNavItems } from '@/components/public-site';

const PublicLayout = ({
    children,
}: Readonly<{ children: React.ReactNode }>) => {
    return (
        <PublicSiteShell
            variant="public"
            items={publicNavItems}
            navLabel="Nawigacja publiczna"
            contentClassName="mx-auto w-full max-w-7xl px-4 py-8 sm:px-10 lg:px-16"
        >
            {children}
        </PublicSiteShell>
    );
};

export default PublicLayout;
