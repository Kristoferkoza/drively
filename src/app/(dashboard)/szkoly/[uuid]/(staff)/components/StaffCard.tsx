import { UserPlus, Users } from 'lucide-react';

import { Badge } from '@/components/ui/badge';

import { pluralizePl } from '@/utils/pluralizePl';

import { DashboardCardWrapper } from '../../components/DashboardCardWrapper';
import { StatCell } from '../../components/StatCell';
import { exampleStaffStats } from '../lib/mock';

export const StaffCard = ({ schoolUuid }: { schoolUuid: string }) => {
    const { totalCount, presentCount, absentCount, pendingCount } =
        exampleStaffStats;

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
            {pendingCount > 0 && (
                <Badge
                    variant="pending"
                    icon={UserPlus}
                    className="mt-2 w-full justify-center px-3 py-2.5 font-bold"
                >
                    {pendingCount} oczekuje na zatwierdzenie
                </Badge>
            )}
        </DashboardCardWrapper>
    );
};
