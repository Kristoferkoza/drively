import type { DriverZonePost } from '../../lib/schemas';

export const formatLearningTime = (minutes: number | null): string => {
    if (minutes === null) return 'Brak danych';
    if (minutes < 60) return `${minutes} min`;

    const hours = Math.floor(minutes / 60);
    const remainingMinutes = minutes % 60;

    if (remainingMinutes === 0) return `${hours} godz.`;

    return `${hours} godz. ${remainingMinutes} min`;
};

export const formatMaterialRating = (material: DriverZonePost): string => {
    if (material.ratingCount === 0) return 'Brak ocen';

    return `${material.ratingAverage.toFixed(1)} (${material.ratingCount})`;
};

export const getBestRatedMaterial = (materials: DriverZonePost[]) =>
    materials
        .filter((material) => material.ratingCount > 0)
        .sort((first, second) => {
            if (first.ratingAverage !== second.ratingAverage) {
                return second.ratingAverage - first.ratingAverage;
            }

            return second.ratingCount - first.ratingCount;
        })[0];

export const getLowestPriceMaterial = (materials: DriverZonePost[]) =>
    materials
        .filter((material) => material.priceAmount !== null)
        .sort((first, second) => {
            const firstPrice = first.priceAmount ?? Number.POSITIVE_INFINITY;
            const secondPrice = second.priceAmount ?? Number.POSITIVE_INFINITY;

            return firstPrice - secondPrice;
        })[0];

export const getShortestMaterial = (materials: DriverZonePost[]) =>
    materials
        .filter((material) => material.estimatedLearningMinutes !== null)
        .sort((first, second) => {
            const firstMinutes =
                first.estimatedLearningMinutes ?? Number.POSITIVE_INFINITY;
            const secondMinutes =
                second.estimatedLearningMinutes ?? Number.POSITIVE_INFINITY;

            return firstMinutes - secondMinutes;
        })[0];
