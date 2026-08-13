import { Button } from '@/components/ui/button';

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
    <div className="flex justify-end">
        <Button
            type="button"
            variant="outline"
            size="sm"
            loading={pending}
            disabled={unreadCount === 0}
            onClick={onMarkAllAsRead}
            className="w-full sm:w-auto"
        >
            Oznacz wszystkie jako przeczytane
        </Button>
    </div>
);
