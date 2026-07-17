import {
    PublicSiteFooter,
    PublicSiteNavbar,
    publicNavItems,
} from '@/components/public-site';

const PublicLayout = ({
    children,
}: Readonly<{ children: React.ReactNode }>) => {
    return (
        // body has overflow-hidden (globals.css) - just like dashboard/landing,
        // this page must have its own inner scroller, otherwise content above
        // the viewport is clipped with no way to scroll to it.
        <div className="bg-background flex h-screen flex-col">
            <div className="flex flex-1 flex-col overflow-x-hidden overflow-y-auto">
                <PublicSiteNavbar
                    items={publicNavItems}
                    variant="public"
                    navLabel="Nawigacja publiczna"
                />
                <main
                    id="main-content"
                    tabIndex={-1}
                    className="mx-auto w-full max-w-7xl grow px-4 py-8 sm:px-10 lg:px-16"
                >
                    {children}
                </main>
                <PublicSiteFooter />
            </div>
        </div>
    );
};

export default PublicLayout;
