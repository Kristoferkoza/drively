'use client';

import { TabNav } from '@/components/tab-nav';

import { studentDetailTabOptions } from '../lib/constants';

interface StudentDetailsTabNavProps {
    baseHref: string;
    children: React.ReactNode;
}

// Every tab here is a stack of self-contained cards, so the default TabNav shell
// made a card inside a card. Scoped here rather than changed in TabNav: other
// consumers render bare tab bodies, so for them that shell is the only surface.
export const StudentDetailsTabNav = ({
    baseHref,
    children,
}: StudentDetailsTabNavProps) => (
    <TabNav
        baseHref={baseHref}
        options={studentDetailTabOptions}
        ariaLabel="Zakładki: Karta kursanta"
        contentClassName="border-0 bg-transparent p-0 shadow-none"
    >
        {children}
    </TabNav>
);
