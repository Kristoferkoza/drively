import { ClipboardCheck } from 'lucide-react';

import { schoolRoutes } from '@/lib/routes';

import { DashboardCardWrapper } from '../../components/DashboardCardWrapper';

export const ExamsCard = ({ schoolUuid }: { schoolUuid: string }) => (
    <DashboardCardWrapper
        title="Egzaminy kursantów"
        href={schoolRoutes.exams.format({ schoolUuid })}
        icon={ClipboardCheck}
        iconColor="blue"
    >
        <div className="py-2">
            <p className="text-muted-foreground text-sm">
                Oznaczaj egzaminy wewnętrzne, zapisuj terminy WORD i aktualizuj
                wyniki kursantów.
            </p>
        </div>
    </DashboardCardWrapper>
);
