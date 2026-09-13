import { EmptyState, EmptyStateAction } from '@/components/EmptyState';

import { dashboardRoutes } from '@/lib/routes';

export const NotificationsEmptyState = () => (
    <EmptyState
        title="Brak powiadomień"
        description={
            'Gdy pojawią się nowe wydarzenia (np. zmiana terminu jazdy, ' +
            'płatność lub egzamin), zobaczysz je tutaj.'
        }
        action={
            <EmptyStateAction href={dashboardRoutes.home.format()}>
                Wróć na stronę główną
            </EmptyStateAction>
        }
    />
);
