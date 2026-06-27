'use client';

import { Car, ClipboardCheck, GraduationCap, LayoutGrid } from 'lucide-react';

import { TabNav, type TabOption } from '@/components/tab-nav';

const courseTabOptions: TabOption[] = [
    { value: '', label: 'Przegląd', icon: LayoutGrid, exact: true },
    { value: 'jazdy', label: 'Jazdy', icon: Car },
    { value: 'formalnosci', label: 'Formalności', icon: ClipboardCheck },
    { value: 'egzaminy', label: 'Egzaminy', icon: GraduationCap },
];

interface CourseTabsProps {
    baseHref: string;
    children: React.ReactNode;
}

export const CourseTabs = ({ baseHref, children }: CourseTabsProps) => (
    <TabNav
        baseHref={baseHref}
        options={courseTabOptions}
        contentClassName="border-0 bg-transparent p-0 shadow-none"
    >
        {children}
    </TabNav>
);
