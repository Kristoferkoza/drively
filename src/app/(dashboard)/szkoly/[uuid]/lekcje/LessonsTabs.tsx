'use client';

import { TabNav } from '@/components/tab-nav';

import { tabOptions } from './lib/constants';

export const LessonsTabs = ({
    uuid,
    children,
}: {
    uuid: string;
    children: React.ReactNode;
}) => (
    <TabNav baseHref={`/szkoly/${uuid}/lekcje`} options={tabOptions}>
        {children}
    </TabNav>
);
