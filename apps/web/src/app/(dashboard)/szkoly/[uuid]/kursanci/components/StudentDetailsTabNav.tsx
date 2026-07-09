'use client';

import { TabNav } from '@/components/tab-nav';

import { studentDetailTabOptions } from '../lib/constants';

interface StudentDetailsTabNavProps {
    baseHref: string;
    children: React.ReactNode;
}

export const StudentDetailsTabNav = ({
    baseHref,
    children,
}: StudentDetailsTabNavProps) => (
    <TabNav baseHref={baseHref} options={studentDetailTabOptions}>
        {children}
    </TabNav>
);
