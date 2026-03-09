import { Wallet } from 'lucide-react';

import { DashboardCardWrapper } from '../../components/DashboardCardWrapper';

export const FinancesCard = ({ schoolUuid }: { schoolUuid: string }) => {
    return (
        <DashboardCardWrapper
            title="Finanse"
            schoolUuid={schoolUuid}
            href="finanse"
            icon={Wallet}
            iconColor="green"
        >
            <div className="py-2">
                <p className="text-muted-foreground text-sm">
                    Zawartość tej sekcji zostanie uzupełniona wkrótce.
                </p>
            </div>
        </DashboardCardWrapper>
    );
};
