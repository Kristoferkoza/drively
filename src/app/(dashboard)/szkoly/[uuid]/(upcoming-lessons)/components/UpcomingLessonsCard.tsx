import { CalendarDays } from 'lucide-react';

import { StaticTable } from '@/components/static-table';

import { DashboardCardWrapper } from '../../components/DashboardCardWrapper';
import { exampleUpcomingLessonsPreview } from '../lib/mock';
import { upcomingLessonsPreviewColumns } from './columns';

export const UpcomingLessonsCard = ({ schoolUuid }: { schoolUuid: string }) => {
    const upcomingLessonsPreview = exampleUpcomingLessonsPreview;
    const data = upcomingLessonsPreview.items;

    return (
        <DashboardCardWrapper
            title="Nadchodzące lekcje"
            schoolUuid={schoolUuid}
            href="nadchodzace-lekcje"
            icon={CalendarDays}
            iconColor="yellow"
        >
            <StaticTable
                data={data}
                columns={upcomingLessonsPreviewColumns}
                getRowKey={(row) => row.uuid}
            />
        </DashboardCardWrapper>
    );
};
