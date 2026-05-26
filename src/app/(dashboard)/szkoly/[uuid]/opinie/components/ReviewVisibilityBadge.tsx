import { StatusBadge } from '@/components/entity/StatusBadge';

interface ReviewVisibilityBadgeProps {
    isPublic: boolean;
}

export const ReviewVisibilityBadge = ({ isPublic }: ReviewVisibilityBadgeProps) => (
    <StatusBadge
        label={isPublic ? 'Publiczna' : 'Ukryta'}
        variant={isPublic ? 'success' : 'warning'}
    />
);
