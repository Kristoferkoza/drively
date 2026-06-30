import { redirect } from 'next/navigation';

import { schoolRoutes } from '@/lib/routes';

export default async function VacationsRedirectPage({
    params,
}: {
    params: Promise<{ uuid: string }>;
}) {
    const { uuid } = await params;
    redirect(`${schoolRoutes.mySchedule.format({ schoolUuid: uuid })}#urlopy`);
}
