import { UserPlus, Users } from 'lucide-react';

import { Badge } from '@/components/ui/badge';

import { schoolRoutes } from '@/lib/routes';
import { pluralizePl } from '@/utils/pluralizePl';

import { DashboardCardWrapper } from '../../components/DashboardCardWrapper';
import { StatCell } from '../../components/StatCell';
import type { StaffStats } from '../lib/schemas';

export const StaffCard = ({
    schoolUuid,
    stats,
}: {
    schoolUuid: string;
    stats: StaffStats;
}) => {
    const { totalCount, presentCount, absentCount, pendingCount } = stats;

    return (
        <DashboardCardWrapper
            title="Pracownicy"
            href={schoolRoutes.staff.format({ schoolUuid })}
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
                        one: 'aktywny',
                        few: 'aktywni',
                        many: 'aktywnych',
                    })}
                />
                <StatCell
                    value={absentCount}
                    label={pluralizePl(absentCount, {
                        one: 'nieaktywny',
                        few: 'nieaktywni',
                        many: 'nieaktywnych',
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
