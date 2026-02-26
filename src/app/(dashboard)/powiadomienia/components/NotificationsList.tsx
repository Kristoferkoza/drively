import { EmptyState } from '@/components/EmptyState';

import type {
    NotificationSection,
    NotificationSectionId,
} from '../lib/schemas';
import { NotificationItem } from './NotificationItem';

const getSectionTitle = (id: NotificationSectionId): string => {
    switch (id) {
        case 'today':
            return 'Dzisiaj';
        case 'yesterday':
            return 'Wczoraj';
        case 'last_7_days':
            return 'Ostatnie 7 dni';
        case 'last_30_days':
            return 'Ostatnie 30 dni';
        case 'older':
            return 'Starsze';
        default: {
            const _exhaustive: never = id;
            return _exhaustive;
        }
    }
};

export const NotificationsList = ({
    sections,
}: {
    sections: NotificationSection[];
}) => {
    const nonEmptySections = sections.filter((s) => s.items.length > 0);

    if (nonEmptySections.length === 0) {
        return (
            <EmptyState
                title="Brak powiadomień"
                description="Gdy pojawią się nowe wydarzenia (np. zmiana terminu jazdy, płatność lub egzamin), zobaczysz je tutaj."
                buttonText="Wróć do dashboardu"
                buttonHref="/dashboard"
            />
        );
    }

    return (
        <div className="space-y-6">
            {nonEmptySections.map((section) => (
                <section key={section.id} className="space-y-2">
                    <h3 className="text-muted-foreground text-sm font-bold tracking-wide uppercase">
                        {getSectionTitle(section.id)}
                    </h3>

                    <ul className="space-y-2">
                        {section.items.map((notification) => (
                            <NotificationItem
                                key={notification.uuid}
                                notification={notification}
                            />
                        ))}
                    </ul>
                </section>
            ))}
        </div>
    );
};
