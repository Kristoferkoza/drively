import { EmptyState } from '@/components/EmptyState';

import { getSchoolDetails } from '@/lib/school/constants';

export default async function SchoolDetailsPage({
    params,
}: {
    params: Promise<{ uuid: string }>;
}) {
    const { uuid } = await params;

    const schoolDetails = await getSchoolDetails(uuid);
    if (!schoolDetails)
        return (
            <EmptyState
                title="Nie znaleźliśmy szukanej szkoły"
                buttonText="Wróć do wyszukiwarki"
                buttonHref="/wyszukiwarka/szkoly"
            />
        );

    return <div className="space-y-6">Szczegóły szkoły</div>;
}
