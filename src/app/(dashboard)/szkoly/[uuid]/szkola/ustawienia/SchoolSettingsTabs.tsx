'use client';

import { useMemo } from 'react';
import { useParams } from 'next/navigation';

import { TabNav } from '@/components/tab-nav';

import { schoolRoutes } from '@/lib/routes';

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
        <TabNav
            baseHref={schoolRoutes.settings.format({ schoolUuid: uuid })}
            options={options}
        >
            {children}
        </TabNav>
    );
}
