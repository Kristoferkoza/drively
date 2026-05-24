import { Car } from 'lucide-react';

import { pluralizePl } from '@/utils/pluralizePl';

import { DashboardCardWrapper } from '../../components/DashboardCardWrapper';
import { StatCell } from '../../components/StatCell';
import type { VehiclesPreviewStats } from '../lib/schemas';

export const VehiclesCard = ({
    schoolUuid,
    stats,
}: {
    schoolUuid: string;
    stats: VehiclesPreviewStats;
}) => {
    const { allCount, availableCount, inServiceCount, retiredCount } = stats;

    return (
        <DashboardCardWrapper
            title="Pojazdy"
            schoolUuid={schoolUuid}
            href="pojazdy"
            icon={Car}
            iconColor="green"
        >
            <div className="grid grid-cols-2 gap-2 py-2 sm:grid-cols-4">
                <StatCell
                    value={allCount}
                    label={pluralizePl(allCount, {
                        one: 'pojazd',
                        few: 'pojazdy',
                        many: 'pojazdów',
                    })}
                />
                <StatCell
                    value={availableCount}
                    label={pluralizePl(availableCount, {
                        one: 'aktywny',
                        few: 'aktywne',
                        many: 'aktywnych',
                    })}
                />
                <StatCell
                    value={inServiceCount}
                    label="w serwisie"
                />
                <StatCell
                    value={retiredCount}
                    label={pluralizePl(retiredCount, {
                        one: 'wycofany',
                        few: 'wycofane',
                        many: 'wycofanych',
                    })}
                />
            </div>
        </DashboardCardWrapper>
    );
};
