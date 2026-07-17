export interface DriverZonePostCardStatusBadgeInput {
    isLegalAlert: boolean;
    contentFreshnessStatus: string;
    contentFreshnessStatusLabel?: string | null;
    isFeatured: boolean;
}

export interface DriverZonePostCardStatusBadge {
    label: string;
    variant: 'warning' | 'default';
}

/**
 * Returns a single status badge by priority: legal alert > outdated content >
 * 'Polecane'. Returns null when none of these cases applies. The commercial
 * label and the kind badge are rendered separately (not by this function).
 */
export const getDriverZonePostCardStatusBadge = (
    post: DriverZonePostCardStatusBadgeInput,
): DriverZonePostCardStatusBadge | null => {
    if (post.isLegalAlert) {
        return { label: 'Alert', variant: 'warning' };
    }

    if (
        post.contentFreshnessStatus !== 'CURRENT' &&
        post.contentFreshnessStatusLabel
    ) {
        return { label: post.contentFreshnessStatusLabel, variant: 'warning' };
    }

    if (post.isFeatured) {
        return { label: 'Polecane', variant: 'default' };
    }

    return null;
};
