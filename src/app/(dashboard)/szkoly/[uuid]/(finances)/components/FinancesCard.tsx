import { Wallet } from 'lucide-react';

import { schoolRoutes } from '@/lib/routes';

import { DashboardCardWrapper } from '../../components/DashboardCardWrapper';
import type { MonthlyIncome } from '../lib/schemas';
import { FinancesChart } from './FinancesChart';

export const FinancesCard = ({
    schoolUuid,
    income,
}: {
    schoolUuid: string;
    income: MonthlyIncome[];
}) => {
    return (
        <DashboardCardWrapper
            title="Finanse"
            href={schoolRoutes.finances.format({ schoolUuid })}
            icon={Wallet}
            iconColor="purple"
        >
            <FinancesChart income={income} />
        </DashboardCardWrapper>
    );
};
