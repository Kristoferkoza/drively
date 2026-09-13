'use client';

import { TabNav } from '@/components/tab-nav';

import { dashboardRoutes } from '@/lib/routes';

import { tabOptions } from './lib/constants';

export const ProfileTabs = ({ children }: { children: React.ReactNode }) => {
    return (
        <TabNav
            baseHref={dashboardRoutes.profile.format()}
            options={tabOptions}
            ariaLabel="Zakładki: Profil"
        >
            {children}
        </TabNav>
    );
};
