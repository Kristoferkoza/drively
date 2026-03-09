import { BookOpen } from 'lucide-react';

import { DashboardCardWrapper } from '../../components/DashboardCardWrapper';

export const PricingCard = ({
    schoolUuid,
}: {
    schoolUuid: string;
}) => {
    return (
        <DashboardCardWrapper
            title="Cennik"
            schoolUuid={schoolUuid}
            href="cennik"
            icon={BookOpen}
            iconColor="blue"
        >
            <div className="py-2">
                <p className="text-muted-foreground text-sm">
                    Zawartość tej sekcji zostanie uzupełniona wkrótce.
                </p>
            </div>
        </DashboardCardWrapper>
    );
};