import type { Metadata } from 'next';

import { Car } from 'lucide-react';

import { DashboardHeader } from '@/components/DashboardHeader';

import { myCourseRoutes } from '@/lib/routes';

import { getMyDrivingHourBalances } from '../lib/api';
import { DrivingHourBalanceList } from './components/DrivingHourBalanceList';

export const metadata: Metadata = {
    title: 'Jazdy doszkalające',
    description: 'Zobacz swoje salda godzin jazd doszkalających w Drively.',
};

export default async function MyDrivingHourBalancesPage() {
    const balances = await getMyDrivingHourBalances();

    return (
        <div className="space-y-6">
            <DashboardHeader
                icon={Car}
                title="Jazdy doszkalające"
                description="Kupione pakiety godzin poza kursem i ich aktualne wykorzystanie"
                backLinkHref={myCourseRoutes.list.format()}
                backLinkText="Wróć do kursów"
            />

            <DrivingHourBalanceList balances={balances} />
        </div>
    );
}
