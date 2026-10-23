'use client';

import { TabNav } from '@/components/tab-nav';

import type { SchoolPolicy } from '@/lib/work-permissions';
import { safeGet } from '@/utils/safe-get';

import {
    getAccessibleAreaTabs,
    type SchoolTabArea,
} from '../lib/school-area-navigation';

const ARIA_LABELS: Record<SchoolTabArea, string> = {
    school: 'Zakładki: Szkoła',
    operations: 'Zakładki: Operacje',
    lessons: 'Zakładki: Jazdy',
    students: 'Zakładki: Kursanci',
    staff: 'Zakładki: Pracownicy',
    vehicles: 'Zakładki: Pojazdy',
    finances: 'Zakładki: Finanse',
    quality: 'Zakładki: Opinie i jakość',
};

type SchoolAreaTabsProps = {
    area: SchoolTabArea;
    schoolSlug: string;
    policy: SchoolPolicy;
    /** Waiting work per tab, keyed by the tab's URL segment. */
    badges?: Partial<Record<string, number>>;
    children: React.ReactNode;
};

// The tabs resolve here, on the client, because a tab's icon is a component a
// server layout cannot hand over.
export const SchoolAreaTabs = ({
    area,
    schoolSlug,
    policy,
    badges,
    children,
}: SchoolAreaTabsProps) => {
    const options = getAccessibleAreaTabs(area, schoolSlug, policy).map(
        (option) => ({ ...option, badge: badges?.[option.value] }),
    );

    return (
        <TabNav
            baseHref={options[0]?.href ?? ''}
            options={options}
            ariaLabel={safeGet(ARIA_LABELS, area) ?? ''}
        >
            {children}
        </TabNav>
    );
};
