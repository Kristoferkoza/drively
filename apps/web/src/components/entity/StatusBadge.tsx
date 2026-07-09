import { Badge, type BadgeVariant } from '@/components/ui/badge';

interface StatusBadgeProps {
    label: string;
    variant: BadgeVariant;
    showIcon?: boolean;
}

/**
 * Shared adapter for status badges. Keep status-to-label mapping in domain helpers.
 */
export const StatusBadge = ({
    label,
    variant,
    showIcon = true,
}: StatusBadgeProps) => (
    <Badge variant={variant} showIcon={showIcon}>
        {label}
    </Badge>
);
