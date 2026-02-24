import { pluralizePl } from '@/utils/pluralizePl';

import { CardWrapper } from '../../components/CardWrapper';
import { StatCell } from '../../components/StatCell';
import { exampleStaffStats } from '../lib/mock';

export const StaffCard = ({ schoolUuid }: { schoolUuid: string }) => {
    const { totalCount, presentCount, absentCount } = exampleStaffStats;

    return (
        <CardWrapper title="Pracownicy" schoolUuid={schoolUuid} href="pracownicy">
            <div className="grid grid-cols-3 gap-2 py-2">
                <StatCell
                    value={totalCount}
                    label={pluralizePl(totalCount, {
                        one: 'pracownik',
                        few: 'pracownicy',
                        many: 'pracowników',
                    })}
                />
                <StatCell
                    value={presentCount}
                    label={pluralizePl(presentCount, {
                        one: 'obecny',
                        few: 'obecni',
                        many: 'obecnych',
                    })}
                />
                <StatCell
                    value={absentCount}
                    label={pluralizePl(absentCount, {
                        one: 'nieobecny',
                        few: 'nieobecni',
                        many: 'nieobecnych',
                    })}
                />
            </div>
        </CardWrapper>
    );
};
