import { Button } from '@/components/ui/button';
import { Spinner } from '@/components/ui/spinner';

interface NotificationsListToolbarProps {
    pending: boolean;
    unreadCount: number;
    onMarkAllAsRead: () => void;
}

export const NotificationsListToolbar = ({
    pending,
    unreadCount,
    onMarkAllAsRead,
}: NotificationsListToolbarProps) => (
    <div className="flex flex-col gap-3 sm:flex-row sm:items-center sm:justify-between">
        <p className="text-muted-foreground text-sm">
            Tu znajdziesz najważniejsze informacje z platformy: terminy jazd,
            płatności, dokumenty, egzaminy i ogłoszenia szkoły.
        </p>

        <Button
            type="button"
            variant="outline"
            size="sm"
            disabled={pending || unreadCount === 0}
            onClick={onMarkAllAsRead}
            className="w-full sm:w-auto"
        >
            Oznacz wszystkie jako przeczytane
            {pending && <Spinner />}
        </Button>
    </div>
);
