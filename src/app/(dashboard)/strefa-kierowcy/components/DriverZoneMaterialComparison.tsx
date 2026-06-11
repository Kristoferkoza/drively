import { Banknote, Clock3, Star } from 'lucide-react';

import type { DriverZonePost } from '../lib/schemas';
import { getDriverZoneMaterialPriceSummary } from '../lib/utils';
import { MaterialComparisonEmptyState } from './material-comparison/MaterialComparisonEmptyState';
import { MaterialComparisonMobileCard } from './material-comparison/MaterialComparisonMobileCard';
import { MaterialComparisonSummaryCard } from './material-comparison/MaterialComparisonSummaryCard';
import { MaterialComparisonTable } from './material-comparison/MaterialComparisonTable';
import {
    formatLearningTime,
    formatMaterialRating,
    getBestRatedMaterial,
    getLowestPriceMaterial,
    getShortestMaterial,
} from './material-comparison/materialComparisonUtils';

interface DriverZoneMaterialComparisonProps {
    materials: DriverZonePost[];
}

export const DriverZoneMaterialComparison = ({
    materials,
}: DriverZoneMaterialComparisonProps) => {
    const lowestPriceMaterial = getLowestPriceMaterial(materials);
    const bestRatedMaterial = getBestRatedMaterial(materials);
    const shortestMaterial = getShortestMaterial(materials);

    if (materials.length === 0) {
        return <MaterialComparisonEmptyState />;
    }

    return (
        <div className="space-y-6">
            <div className="grid gap-4 md:grid-cols-3">
                <MaterialComparisonSummaryCard
                    icon={Banknote}
                    label="Najniższa cena"
                    value={
                        lowestPriceMaterial
                            ? getDriverZoneMaterialPriceSummary(
                                  lowestPriceMaterial,
                              )
                            : 'Brak cen'
                    }
                />
                <MaterialComparisonSummaryCard
                    icon={Star}
                    label="Najwyższa ocena"
                    value={
                        bestRatedMaterial
                            ? formatMaterialRating(bestRatedMaterial)
                            : 'Brak ocen'
                    }
                />
                <MaterialComparisonSummaryCard
                    icon={Clock3}
                    label="Najkrótszy materiał"
                    value={
                        shortestMaterial
                            ? formatLearningTime(
                                  shortestMaterial.estimatedLearningMinutes,
                              )
                            : 'Brak danych'
                    }
                />
            </div>

            <div className="grid gap-4 lg:hidden">
                {materials.map((material) => (
                    <MaterialComparisonMobileCard
                        key={material.uuid}
                        material={material}
                    />
                ))}
            </div>

            <MaterialComparisonTable materials={materials} />
        </div>
    );
};
