import { pluralizePl } from '@/utils/pluralizePl';

import { CardWrapper } from '../../components/CardWrapper';
import { exampleStaffStats } from '../lib/mock';

interface StatCellProps {
    value: number;
    label: string;
}

const StatCell = ({ value, label }: StatCellProps) => (
    <div className="bg-card flex flex-col items-center">
        <p className="text-2xl font-bold">{value}</p>
        <p className="text-muted-foreground text-sm">{label}</p>
    </div>
);

export const StaffCard = () => {
    const { totalCount, presentCount, absentCount } = exampleStaffStats;

    return (
        <CardWrapper title="Pracownicy" schoolUuid='10' href='pracownicy'>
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
