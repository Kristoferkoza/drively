import { getSchoolDetails } from '@/lib/school/constants';

export default async function SchoolDetailsPage({
    params,
}: {
    params: Promise<{ uuid: string }>;
}) {
    const { uuid } = await params;

    const schoolDetails = await getSchoolDetails(uuid);
    if (!schoolDetails)
        throw new Error('wyszukiwarka/szkoly/[uuid] SCHOOL DETAILS');

    return <div className="space-y-6">Szczegóły szkoły</div>;
}
