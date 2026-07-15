import {
    PublicSiteFooter,
    PublicSiteNavbar,
    publicNavItems,
} from '@/components/public-site';

const PublicLayout = ({
    children,
}: Readonly<{ children: React.ReactNode }>) => {
    return (
        // body ma overflow-hidden (globals.css) - tak jak dashboard/landing
        // strona musi miec wlasny wewnetrzny scroller, inaczej tresc powyzej
        // viewportu jest ucinana bez mozliwosci przewiniecia.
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
