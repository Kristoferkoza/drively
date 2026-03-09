import { Star } from 'lucide-react';

import { DashboardCardWrapper } from '../../components/DashboardCardWrapper';

export const ReviewsCard = ({
    schoolUuid,
}: {
    schoolUuid: string;
}) => {
    return (
        <DashboardCardWrapper
            title="Opinie i zdawalność"
            schoolUuid={schoolUuid}
            href="opinie"
            icon={Star}
            iconColor="yellow"
        >
            <div className="py-2">
                <p className="text-muted-foreground text-sm">
                    Zawartość tej sekcji zostanie uzupełniona wkrótce.
                </p>
            </div>
        </DashboardCardWrapper>
    );
};