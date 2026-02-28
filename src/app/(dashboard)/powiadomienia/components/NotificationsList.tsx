'use client';

import { useCallback, useEffect, useMemo, useState } from 'react';

import { EmptyState } from '@/components/EmptyState';
import { SectionHeader } from '@/components/SectionHeader';

import type { NotificationSection } from '../lib/schemas';
import { getSectionTitle } from '../lib/utils';
import { NotificationItem } from './NotificationItem';

export const NotificationsList = ({
    sections,
}: {
    sections: NotificationSection[];
}) => {
    const [localSections, setLocalSections] =
        useState<NotificationSection[]>(sections);

    useEffect(() => {
        setLocalSections(sections);
    }, [sections]);

    const onMarkAsRead = useCallback((uuid: string) => {
        setLocalSections((prev) =>
            prev.map((section) => ({
                ...section,
                items: section.items.map((n) =>
                    n.uuid === uuid ? { ...n, read: true } : n,
                ),
            })),
        );
    }, []);

    const nonEmptySections = useMemo(
        () => localSections.filter((s) => s.items.length > 0),
        [localSections],
    );

    if (nonEmptySections.length === 0) {
        return (
            <EmptyState
                title="Brak powiadomień"
                description="Gdy pojawią się nowe wydarzenia (np. zmiana terminu jazdy, płatność lub egzamin), zobaczysz je tutaj."
                buttonText="Wróć na stronę główną"
                buttonHref="/strona-glowna"
            />
        );
    }

    return (
        <div className="space-y-6">
            {nonEmptySections.map((section) => (
                <section key={section.id} className="space-y-2">
                    <SectionHeader
                        label={getSectionTitle(section.id)}
                        headingTag="h3"
                    />

                    <ul className="space-y-2">
                        {section.items.map((notification) => (
                            <li key={notification.uuid}>
                                <NotificationItem
                                    notification={notification}
                                    onMarkAsRead={onMarkAsRead}
                                />
                            </li>
                        ))}
                    </ul>
                </section>
            ))}
        </div>
    );
};
