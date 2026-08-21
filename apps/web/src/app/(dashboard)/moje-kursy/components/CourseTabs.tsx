'use client';

import {
    Car,
    ClipboardCheck,
    GraduationCap,
    LayoutGrid,
    MessageCircle,
} from 'lucide-react';

import { TabNav, type TabOption } from '@/components/tab-nav';

const getCourseTabOptions = (chatUnreadCount?: number): TabOption[] => [
    { value: '', label: 'Przegląd', icon: LayoutGrid, exact: true },
    { value: 'jazdy', label: 'Jazdy', icon: Car },
    { value: 'formalnosci', label: 'Formalności', icon: ClipboardCheck },
    { value: 'egzaminy', label: 'Egzaminy', icon: GraduationCap },
    {
        value: 'wiadomosci',
        label: 'Wiadomości',
        icon: MessageCircle,
        badge: chatUnreadCount,
    },
];

interface CourseTabsProps {
    baseHref: string;
    chatUnreadCount?: number;
    children: React.ReactNode;
}

export const CourseTabs = ({
    baseHref,
    chatUnreadCount,
    children,
}: CourseTabsProps) => (
    <TabNav
        baseHref={baseHref}
        options={getCourseTabOptions(chatUnreadCount)}
        ariaLabel="Zakładki: Kurs"
        contentClassName="border-0 bg-transparent p-0 shadow-none"
    >
        {children}
    </TabNav>
);
