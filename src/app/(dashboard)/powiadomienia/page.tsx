import { Bell } from 'lucide-react';

import { DashboardHeader } from '@/components/DashboardHeader';

import { formatCountPl } from '@/utils/pluralizePl';

import { getNotificationsMock } from './lib/mock';
import { getUnreadNotificationsCount } from './lib/utils';

export default async function NotificationsPage() {
    const notifications = await getNotificationsMock({ delayMs: 600 });
    const unreadCount = getUnreadNotificationsCount(notifications);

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

            {/* Notifications List Component */}
        </div>
    );
}
