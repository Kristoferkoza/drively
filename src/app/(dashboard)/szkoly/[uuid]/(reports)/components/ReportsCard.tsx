import { FileText } from 'lucide-react';

import { DashboardCardWrapper } from '../../components/DashboardCardWrapper';

export const ReportsCard = ({ schoolUuid }: { schoolUuid: string }) => {
    return (
        <DashboardCardWrapper
            title="Raporty i dokumenty"
            schoolUuid={schoolUuid}
            href="raporty"
            icon={FileText}
            iconColor="purple"
        >
            <div className="py-2">
                <p className="text-muted-foreground text-sm">
                    Zawartość tej sekcji zostanie uzupełniona wkrótce.
                </p>
            </div>
        </DashboardCardWrapper>
    );
};
