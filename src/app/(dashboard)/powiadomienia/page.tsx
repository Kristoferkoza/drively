import type { Metadata } from 'next';

import { Bell } from 'lucide-react';
import type { SearchParams } from 'nuqs/server';

import { DashboardHeader } from '@/components/DashboardHeader';

import { formatCountPl } from '@/utils/pluralizePl';

import { NotificationsList } from './components/NotificationsList';
import { getMyNotifications } from './lib/api';
import { loadNotificationsSearchParams } from './lib/searchParams';
import { groupNotificationsByDate } from './lib/utils';

export const metadata: Metadata = {
    title: 'Powiadomienia',
    description:
        'Sprawdzaj nowe powiadomienia i bądź na bieżąco z ważnymi informacjami.',
};

const NotificationsPage = async ({
    searchParams,
}: {
    searchParams: Promise<SearchParams>;
}) => {
    const { status, limit, offset } =
        await loadNotificationsSearchParams(searchParams);
    const notifications = await getMyNotifications({ status, limit, offset });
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

            <NotificationsList
                sections={groupNotificationsByDate(notifications.items)}
                totalCount={notifications.totalCount}
                unreadCount={notifications.unreadCount}
            />
        </div>
    );
};

export default NotificationsPage;
