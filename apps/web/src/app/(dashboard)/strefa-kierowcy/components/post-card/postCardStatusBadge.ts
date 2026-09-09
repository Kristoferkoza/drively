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

/** One badge by priority: legal alert, then outdated content, then 'Polecane'. */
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
