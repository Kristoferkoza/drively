'use client';

import { TabNav } from '@/components/tab-nav';

import { studentDetailTabOptions } from '../lib/constants';

interface StudentDetailsTabNavProps {
    baseHref: string;
    children: React.ReactNode;
}

/**
 * The student card's tabs.
 *
 * Every tab of this screen is a stack of self-contained cards, so the default
 * TabNav shell (a rounded, shadowed surface) made a card inside a card and gave
 * the densest screen in the product three box levels: shell, section card,
 * inner box. DESIGN.md rule 1 allows one container per level, and the visual
 * direction says the edge carries meaning, not the shadow.
 *
 * Scoped here rather than changed in TabNav: the other consumers (profile,
 * school areas, finance offer) render bare tab bodies, so for them that shell
 * is the only surface there is.
 */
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
