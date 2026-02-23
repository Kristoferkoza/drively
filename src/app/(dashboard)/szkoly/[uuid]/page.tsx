import { Building2 } from 'lucide-react';

import { DashboardHeader } from '@/components/DashboardHeader';

import { SchoolDetailsCards } from './components/SchoolDetailsCards';

export default function SchoolDetailsPage() {
    return (
        <div className="space-y-6">
            <DashboardHeader
                icon={Building2}
                title="Szczegóły szkoły"
                description="Elka Warszawa"
            />

            <SchoolDetailsCards />
        </div>
    );
}
