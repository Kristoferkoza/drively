import { EmptyState } from '@/components/EmptyState';

import { getSchoolDetails } from '@/lib/school/constants';

import { SchoolDetails } from './components/SchoolDetails';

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

    return <SchoolDetails school={schoolDetails} selectedCategory={null} />;
}
