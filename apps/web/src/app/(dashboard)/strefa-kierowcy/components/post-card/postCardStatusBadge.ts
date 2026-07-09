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
 * Zwraca jeden badge statusowy wg priorytetu: alert prawny > nieaktualna treść >
 * Polecane. Zwraca null, gdy żadna z sytuacji nie zachodzi. Etykieta komercyjna
 * i badge rodzaju są renderowane osobno (nie przez te funkcje).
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
