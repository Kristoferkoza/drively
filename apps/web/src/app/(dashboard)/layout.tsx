import type { Metadata } from 'next';
import { cookies, headers } from 'next/headers';
import { redirect } from 'next/navigation';

import { NuqsAdapter } from 'nuqs/adapters/next/app';

import { createNextPathHref } from '@/lib/auth/next-path';
import { formatFullName } from '@/lib/formatters/name';
import { appendQueryString, authRoutes } from '@/lib/routes';
import { getCurrentUser } from '@/server';

import { Footer } from '../../components/Footer';
import type { DashboardAccount } from './components/AccountMenu';
import { BottomNav } from './components/BottomNav';
import { DashboardNavStateProvider } from './components/DashboardNavStateProvider';
import { DashboardScrollArea } from './components/DashboardScrollArea';
import { Sidebar } from './components/Sidebar';
import { getDashboardNavState } from './lib/api';
import { SIDEBAR_COLLAPSED_COOKIE } from './lib/sidebar-preference';

export const dynamic = 'force-dynamic';

export const metadata: Metadata = {
    title: 'Panel użytkownika',
    description:
        'Bezpieczny panel do nauki teorii, obsługi kursów, płatności i komunikacji ze szkołą jazdy.',
    robots: {
        index: false,
        follow: false,
    },
};

const RootLayout = async ({
    children,
}: Readonly<{
    children: React.ReactNode;
}>) => {
    const profile = await getCurrentUser();
    if (!profile) {
        // Keep where they were heading so sign-in returns them there.
        const pathname = (await headers()).get('x-pathname');
        redirect(createNextPathHref(authRoutes.login.format(), pathname));
    }

    if (!profile.emailVerifiedAt) {
        redirect(
            appendQueryString(
                authRoutes.checkEmail.format(),
                new URLSearchParams({ email: profile.email }),
            ),
        );
    }

    // Article 7(1) GDPR asks the controller to show what somebody agreed to, and
    // an account holding an acceptance of a text that no longer exists cannot
    // answer that.
    if (profile.pendingLegalDocuments.length > 0) {
        redirect(authRoutes.consents.format());
    }

    const navState = await getDashboardNavState();
    const account: DashboardAccount = {
        fullName: formatFullName(profile, profile.email),
        email: profile.email,
        avatarUrl: profile.avatarUrl ?? null,
    };
    const collapsedSidebar =
        (await cookies()).get(SIDEBAR_COLLAPSED_COOKIE)?.value === '1';

    return (
        <NuqsAdapter>
            <DashboardNavStateProvider initialNavState={navState}>
                <div className="bg-background flex h-dvh w-full">
                    <Sidebar
                        defaultCollapsed={collapsedSidebar}
                        account={account}
                    />
                    <DashboardScrollArea>
                        <main
                            id="main-content"
                            tabIndex={-1}
                            className="grow px-4 py-6 pb-24 md:px-10 md:py-10 md:pb-4 lg:px-16"
                        >
                            {children}
                        </main>
                        <Footer className="hidden md:flex" />
                    </DashboardScrollArea>
                    <BottomNav account={account} />
                </div>
            </DashboardNavStateProvider>
        </NuqsAdapter>
    );
};

export default RootLayout;
