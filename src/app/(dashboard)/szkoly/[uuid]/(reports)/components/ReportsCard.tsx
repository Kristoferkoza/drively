import { FileText } from 'lucide-react';

import { schoolRoutes } from '@/lib/routes';

import { DashboardCardWrapper } from '../../components/DashboardCardWrapper';

export const ReportsCard = ({ schoolUuid }: { schoolUuid: string }) => {
    return (
        <DashboardCardWrapper
            title="Dokumenty kursantów"
            href={schoolRoutes.documents.format({ schoolUuid })}
            icon={FileText}
            iconColor="green"
        >
            <div className="py-2">
                <p className="text-muted-foreground text-sm">
                    Sprawdzaj PKK, orzeczenia lekarskie, zgody opiekunów i
                    dokumenty wymagane dla kategorii zawodowych.
                </p>
            </div>
        </DashboardCardWrapper>
    );
};
