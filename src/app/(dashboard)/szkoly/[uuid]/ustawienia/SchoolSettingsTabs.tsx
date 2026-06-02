'use client';

import { useMemo } from 'react';
import { useParams } from 'next/navigation';

import { TabNav } from '@/components/tab-nav';

import {
    getSchoolSettingsTabOptionsByValues,
    type SchoolSettingsTabValue,
} from './lib/constants';

export function SchoolSettingsTabs({
    children,
    tabValues,
}: {
    children: React.ReactNode;
    tabValues: SchoolSettingsTabValue[];
}) {
    const params = useParams<{ uuid: string }>();
    const uuid = params.uuid;
    const options = useMemo(
        () => getSchoolSettingsTabOptionsByValues(tabValues),
        [tabValues],
    );

    return (
        <TabNav baseHref={`/szkoly/${uuid}/ustawienia`} options={options}>
            {children}
        </TabNav>
    );
}
