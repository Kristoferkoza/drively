import { Button } from '@/components/ui/button';

interface MarkAllAsReadButtonProps {
    pending: boolean;
    unreadCount: number;
    onMarkAllAsRead: () => void;
}

export const MarkAllAsReadButton = ({
    pending,
    unreadCount,
    onMarkAllAsRead,
}: MarkAllAsReadButtonProps) => (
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
);
