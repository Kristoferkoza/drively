import { pluralizePl } from '@/utils/pluralizePl';

import { CardWrapper } from '../../components/CardWrapper';
import { StatCell } from '../../components/StatCell';
import { exampleVehiclesStats } from '../lib/mock';

export const VehiclesCard = ({ schoolUuid }: { schoolUuid: string }) => {
    const { allCount, availableCount, inServiceCount } = exampleVehiclesStats;

    return (
        <CardWrapper title="Pojazdy" schoolUuid={schoolUuid} href="pojazdy">
            <div className="grid grid-cols-3 gap-2 py-2">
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
                        one: 'dostępny',
                        few: 'dostępne',
                        many: 'dostępnych',
                    })}
                />
                <StatCell
                    value={inServiceCount}
                    label={pluralizePl(inServiceCount, {
                        one: 'w serwisie',
                        few: 'w serwisie',
                        many: 'w serwisie',
                    })}
                />
            </div>
        </CardWrapper>
    );
};
