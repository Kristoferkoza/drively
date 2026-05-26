'use client';

import { useParams } from 'next/navigation';

import { TabNav } from '@/components/tab-nav';

import type { TabOption } from '@/components/tab-nav';

export function SchoolSettingsTabs({
    children,
    options,
}: {
    children: React.ReactNode;
    options: TabOption[];
}) {
    const params = useParams<{ uuid: string }>();
    const uuid = params.uuid;

    return (
        <TabNav baseHref={`/szkoly/${uuid}/ustawienia`} options={options}>
            {children}
        </TabNav>
    );
}
