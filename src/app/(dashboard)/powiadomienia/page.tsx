import type { Metadata } from 'next';

import { Bell } from 'lucide-react';

import { DashboardHeader } from '@/components/DashboardHeader';

import { formatCountPl } from '@/utils/pluralizePl';

import { NotificationsList } from './components/NotificationsList';
import { getMyNotificationsMock } from './lib/mock';

export const metadata: Metadata = {
    title: 'Powiadomienia',
    description:
        'Sprawdzaj nowe powiadomienia i bądź na bieżąco z ważnymi informacjami.',
};

export default async function NotificationsPage() {
    const notifications = await getMyNotificationsMock({ delayMs: 600 });
    const unreadCount = notifications.unreadCount;

    const description = formatCountPl(unreadCount, {
        one: 'nieprzeczytane',
        few: 'nieprzeczytane',
        many: 'nieprzeczytanych',
    });

    return (
        <div className="space-y-6">
            <DashboardHeader
                icon={Bell}
                title="Powiadomienia"
                description={description}
            />

            <NotificationsList sections={notifications.sections} />
        </div>
    );
}
