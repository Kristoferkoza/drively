import { TrendingUp, UserX, Users } from 'lucide-react';

import { IconText } from '@/components/IconText';
import { Badge } from '@/components/ui/badge';

import { schoolRoutes } from '@/lib/routes';

import { DashboardCardWrapper } from '../../components/DashboardCardWrapper';
import type { StudentsCardStats } from '../lib/schemas';

export const StudentsCard = ({
    schoolUuid,
    stats,
}: {
    schoolUuid: string;
    stats: StudentsCardStats;
}) => {
    const { activeStudents, newStudentsThisMonth, unassignedActiveStudents } =
        stats;

    return (
        <DashboardCardWrapper
            title="Kursanci"
            href={schoolRoutes.students.format({ schoolUuid })}
            icon={Users}
            iconColor="purple"
            contentClassName="pt-2 space-y-4"
        >
            <div className="space-y-1">
                <div className="flex items-baseline gap-2">
                    <span className="text-foreground text-3xl font-bold">
                        {activeStudents}
                    </span>
                    <span className="text-muted-foreground">aktywnych</span>
                </div>

                <IconText
                    icon={TrendingUp}
                    iconClassName="size-4"
                    className="text-xs font-bold text-green-600"
                >
                    +{newStudentsThisMonth} w tym miesiącu
                </IconText>
            </div>

            {unassignedActiveStudents > 0 ? (
                <Badge
                    variant="destructive"
                    icon={UserX}
                    className="w-full justify-center px-3 py-2.5 font-bold"
                >
                    {unassignedActiveStudents} bez przypisanego instruktora
                </Badge>
            ) : (
                <Badge
                    variant="success"
                    icon={Users}
                    className="w-full justify-center px-3 py-2.5 font-bold"
                >
                    Wszyscy mają instruktora
                </Badge>
            )}
        </DashboardCardWrapper>
    );
};
