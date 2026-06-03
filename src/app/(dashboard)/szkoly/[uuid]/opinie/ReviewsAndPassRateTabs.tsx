'use client';

import { TabNav } from '@/components/tab-nav';

import { tabOptions } from './lib/tabs';

export const ReviewsAndPassRateTabs = ({
    uuid,
    children,
}: {
    uuid: string;
    children: React.ReactNode;
}) => (
    <TabNav
        baseHref={`/szkoly/${uuid}/opinie`}
        options={tabOptions}
        contentClassName="border-0 bg-transparent p-0 shadow-none"
    >
        {children}
    </TabNav>
);
