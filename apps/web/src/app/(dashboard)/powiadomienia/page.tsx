import type { Metadata } from 'next';

import type { SearchParams } from 'nuqs/server';

import { formatCountPl } from '@/utils/pluralize-pl';

import { NotificationsScreen } from './components/NotificationsScreen';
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

    const description = formatCountPl(notifications.unreadCount, {
        one: 'nieprzeczytane',
        few: 'nieprzeczytane',
        many: 'nieprzeczytanych',
    });

    return (
        <NotificationsScreen
            description={description}
            sections={groupNotificationsByDate(notifications.items)}
            totalCount={notifications.totalCount}
            unreadCount={notifications.unreadCount}
        />
    );
};

export default NotificationsPage;
