import { Car } from 'lucide-react';

import { DashboardHeader } from '@/components/DashboardHeader';

export default function SchoolsPage() {
    return (
        <div className="space-y-6">
            <DashboardHeader
                icon={Car}
                title="Szkoły jazdy"
                description="Wybierz kategorię prawa jazdy, która Cię interesuje"
            />
        </div>
    );
}
