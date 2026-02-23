import { StaticTable } from '@/components/static-table';
import { Card, CardContent, CardHeader, CardTitle } from '@/components/ui/card';

import { exampleUpcomingLessonsPreview } from '../lib/mock';
import { upcomingLessonsPreviewColumns } from './columns';

export const UpcomingLessonsCard = () => {
    const upcomingLessonsPreview = exampleUpcomingLessonsPreview;
    const data = upcomingLessonsPreview.items;
    
    return (
        <Card>
            <CardHeader>
                <CardTitle>Nadchodzące lekcje</CardTitle>
            </CardHeader>

            <CardContent>
                <StaticTable
                    data={data}
                    columns={upcomingLessonsPreviewColumns}
                    getRowKey={(row) => row.uuid}
                />
            </CardContent>
        </Card>
    );
};
