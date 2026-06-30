import { redirect } from 'next/navigation';

import { schoolRoutes } from '@/lib/routes';

export default async function ExtraAvailabilityRedirectPage({
    params,
}: {
    params: Promise<{ uuid: string }>;
}) {
    const { uuid } = await params;
    redirect(
        `${schoolRoutes.mySchedule.format({ schoolUuid: uuid })}#dodatkowe-terminy`,
    );
}
