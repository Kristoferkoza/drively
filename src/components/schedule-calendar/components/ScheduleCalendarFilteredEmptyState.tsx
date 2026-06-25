import { EyeOff } from 'lucide-react';

import { EmptyState } from '@/components/EmptyState';

import { ScheduleCalendarLegendShowAllButton } from './ScheduleCalendarLegendShowAllButton';

interface ScheduleCalendarFilteredEmptyStateProps {
    filterParamName: string;
    hiddenCount: number;
    totalCount: number;
}

/** Explains an empty-looking timeline caused by active legend filters. */
export const ScheduleCalendarFilteredEmptyState = ({
    filterParamName,
    hiddenCount,
    totalCount,
}: ScheduleCalendarFilteredEmptyStateProps) => (
    <EmptyState
        variant="compact"
        icon={EyeOff}
        className="border-blue-600/20 bg-blue-600/10 px-4 py-5"
        title="Zdarzenia są ukryte przez legendę"
        description={`Ukryto ${hiddenCount} z ${totalCount} typów zdarzeń. Pokaż wszystkie typy, żeby ponownie zobaczyć dane w kalendarzu.`}
        action={
            <ScheduleCalendarLegendShowAllButton
                filterParamName={filterParamName}
                className="bg-card"
            />
        }
    />
);
