'use client';

import { useParams } from 'next/navigation';

import { TabNav } from '@/components/tab-nav';

import { tabOptions } from './lib/constants';

export function SchoolSettingsTabs({
    children,
}: {
    children: React.ReactNode;
}) {
    const params = useParams<{ uuid: string }>();
    const uuid = params.uuid;

    return (
        <TabNav baseHref={`/szkoly/${uuid}/ustawienia`} options={tabOptions}>
            {children}
        </TabNav>
    );
}
