import { SectionHeader } from '@/components/SectionHeader';

import type { NotificationSection as NotificationSectionType } from '../../lib/schemas';
import { getSectionTitle } from '../../lib/utils';
import { NotificationItem } from '../NotificationItem';

interface NotificationsSectionProps {
    section: NotificationSectionType;
    onMarkAsRead: (uuid: string) => void;
}

export const NotificationsSection = ({
    section,
    onMarkAsRead,
}: NotificationsSectionProps) => (
    <section className="space-y-2">
        <SectionHeader label={getSectionTitle(section.id)} headingTag="h3" />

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
);
