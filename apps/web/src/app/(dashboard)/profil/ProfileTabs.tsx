'use client';

import { TabNav } from '@/components/tab-nav';

import { tabOptions } from './lib/constants';

export const ProfileTabs = ({ children }: { children: React.ReactNode }) => {
    return (
        <TabNav
            baseHref="/profil"
            options={tabOptions}
            ariaLabel="Zakładki: Profil"
        >
            {children}
        </TabNav>
    );
};
