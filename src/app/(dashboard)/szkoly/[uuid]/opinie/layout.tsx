import { Star } from 'lucide-react';

import { DashboardHeader } from '@/components/DashboardHeader';

import { getSchoolAccessOrNotFound } from '../lib/access';
import { ReviewsAndPassRateTabs } from './ReviewsAndPassRateTabs';

export default async function ReviewsLayout({
    children,
    params,
}: {
    children: React.ReactNode;
    params: Promise<{ uuid: string }>;
}) {
    const { uuid } = await params;
    await getSchoolAccessOrNotFound(uuid, {
        requireGroupsAny: ['reviewView'],
    });

    return (
        <div className="space-y-6">
            <DashboardHeader
                title="Opinie i zdawalność"
                description="Analizuj opinie kursantów oraz realną zdawalność z praktycznych egzaminów WORD."
                icon={Star}
                iconColor="yellow"
                backLinkHref={`/szkoly/${uuid}`}
                backLinkText="Wróć do strony głównej"
            />

            <ReviewsAndPassRateTabs uuid={uuid}>
                {children}
            </ReviewsAndPassRateTabs>
        </div>
    );
}
