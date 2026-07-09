'use client';

import { TabNav } from '@/components/tab-nav';

import type { WorkPermissions } from '@/lib/work-permissions';

import { getFinanceOfferTabOptions } from '../lib/constants';

export const FinanceOfferTabs = ({
    schoolUuid,
    permissions,
    children,
}: {
    schoolUuid: string;
    permissions: WorkPermissions;
    children: React.ReactNode;
}) => {
    const options = getFinanceOfferTabOptions(schoolUuid, permissions);

    return (
        <TabNav baseHref={options[0]?.href ?? ''} options={options}>
            {children}
        </TabNav>
    );
};
