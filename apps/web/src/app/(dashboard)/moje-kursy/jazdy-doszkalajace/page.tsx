import type { Metadata } from 'next';
import Link from 'next/link';

import { Car } from 'lucide-react';

import { DashboardHeader } from '@/components/DashboardHeader';
import { Button } from '@/components/ui/button';

import { myCourseRoutes } from '@/lib/routes';

import { getMyDrivingHourBalances } from '../lib/api';
import { DrivingHourBalanceList } from './components/DrivingHourBalanceList';

export const metadata: Metadata = {
    title: 'Jazdy doszkalające',
    description: 'Zobacz swoje salda godzin jazd doszkalających w Drivingo.',
};

const MyDrivingHourBalancesPage = async () => {
    const balances = await getMyDrivingHourBalances();

    return (
        <div className="space-y-6">
            <DashboardHeader
                icon={Car}
                title="Jazdy doszkalające"
                description="Kupione pakiety godzin poza kursem i ich aktualne wykorzystanie"
                backLinkHref={myCourseRoutes.list.format()}
                backLinkText="Wróć do kursów"
            >
                <Button variant="outline" asChild>
                    <Link href={myCourseRoutes.serviceOrders.format()}>
                        Moje usługi
                    </Link>
                </Button>
            </DashboardHeader>

            <DrivingHourBalanceList balances={balances} />
        </div>
    );
};

export default MyDrivingHourBalancesPage;
