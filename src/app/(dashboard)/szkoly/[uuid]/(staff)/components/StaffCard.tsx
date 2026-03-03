import { Users } from 'lucide-react';

import { pluralizePl } from '@/utils/pluralizePl';

import { StatCell } from '../../components/StatCell';
import { exampleStaffStats } from '../lib/mock';
import { DashboardCardWrapper } from '../../components/DashboardCardWrapper';

export const StaffCard = ({ schoolUuid }: { schoolUuid: string }) => {
    const { totalCount, presentCount, absentCount } = exampleStaffStats;

    return (
        <DashboardCardWrapper
            title="Pracownicy"
            schoolUuid={schoolUuid}
            href="pracownicy"
            icon={Users}
            iconColor="purple"
        >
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
        </DashboardCardWrapper>
    );
};
