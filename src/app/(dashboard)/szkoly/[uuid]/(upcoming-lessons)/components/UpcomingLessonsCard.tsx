import { StaticTable } from '@/components/static-table';

import { CardWrapper } from '../../components/CardWrapper';
import { exampleUpcomingLessonsPreview } from '../lib/mock';
import { upcomingLessonsPreviewColumns } from './columns';

export const UpcomingLessonsCard = ({ schoolUuid }: { schoolUuid: string }) => {
    const upcomingLessonsPreview = exampleUpcomingLessonsPreview;
    const data = upcomingLessonsPreview.items;

    return (
        <CardWrapper
            title="Nadchodzące lekcje"
            schoolUuid={schoolUuid}
            href="nadchodzace-lekcje"
        >
            <StaticTable
                data={data}
                columns={upcomingLessonsPreviewColumns}
                getRowKey={(row) => row.uuid}
            />
        </CardWrapper>
    );
};
