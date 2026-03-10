import { Wallet } from 'lucide-react';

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
            schoolUuid={schoolUuid}
            href="finanse"
            icon={Wallet}
            iconColor="purple"
        >
            <FinancesChart income={income} />
        </DashboardCardWrapper>
    );
};
