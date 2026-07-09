import { EmptyState, EmptyStateAction } from '@/components/EmptyState';

export const NotificationsEmptyState = () => (
    <EmptyState
        title="Brak powiadomień"
        description={
            'Gdy pojawią się nowe wydarzenia (np. zmiana terminu jazdy, ' +
            'płatność lub egzamin), zobaczysz je tutaj.'
        }
        action={
            <EmptyStateAction href="/strona-glowna">
                Wróć na stronę główną
            </EmptyStateAction>
        }
    />
);
