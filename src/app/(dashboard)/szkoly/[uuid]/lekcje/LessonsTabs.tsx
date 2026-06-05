'use client';

import { TabNav } from '@/components/tab-nav';

import { schoolRoutes } from '@/lib/routes';

import { tabOptions } from './lib/constants';

export const LessonsTabs = ({
    uuid,
    children,
}: {
    uuid: string;
    children: React.ReactNode;
}) => (
    <TabNav
        baseHref={schoolRoutes.lessons.format({ schoolUuid: uuid })}
        options={tabOptions}
    >
        {children}
    </TabNav>
);
