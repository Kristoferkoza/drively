'use client';

import { TabNav } from '@/components/tab-nav';

import type { SchoolPolicy } from '@/lib/work-permissions';

import { getFinanceOfferTabOptions } from '../lib/constants';

export const FinanceOfferTabs = ({
    schoolSlug,
    policy,
    children,
}: {
    schoolSlug: string;
    policy: SchoolPolicy;
    children: React.ReactNode;
}) => {
    const options = getFinanceOfferTabOptions(schoolSlug, policy);

    return (
        <TabNav baseHref={options[0]?.href ?? ''} options={options}>
            {children}
        </TabNav>
    );
};
