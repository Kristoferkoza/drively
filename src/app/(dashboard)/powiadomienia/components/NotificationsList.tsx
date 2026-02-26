import { EmptyState } from '@/components/EmptyState';

import type {
    NotificationSection,
    NotificationSectionId,
} from '../lib/schemas';

const getSectionTitle = (id: NotificationSectionId): string => {
    switch (id) {
        case 'future':
            return 'Nadchodzące';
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
            // Exhaustiveness check (na wypadek rozbudowy enumów)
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
                        {section.items.map((n) => (
                            <li key={n.uuid}>
                                {/* TODO: podmień na swój komponent */}
                                <div className="rounded-md border p-3">
                                    <div className="flex items-center justify-between gap-3">
                                        <p className="font-medium">{n.title}</p>
                                        {!n.read && (
                                            <span className="text-muted-foreground text-xs">
                                                • new
                                            </span>
                                        )}
                                    </div>
                                    <p className="text-muted-foreground text-sm">
                                        {n.message}
                                    </p>
                                </div>
                            </li>
                        ))}
                    </ul>
                </section>
            ))}
        </div>
    );
};
