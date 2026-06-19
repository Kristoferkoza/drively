import { redirect } from 'next/navigation';

import { getDefaultSchoolProfileAreaHref } from '../_shared/lib/schoolAreaNavigation';
import { getSchoolAccessOrNotFound } from '../lib/access';

export default async function SchoolProfilePage({
    params,
}: {
    params: Promise<{ uuid: string }>;
}) {
    const { uuid } = await params;
    const { schoolDetails } = await getSchoolAccessOrNotFound(uuid);

    redirect(
        getDefaultSchoolProfileAreaHref(uuid, schoolDetails.permissions),
    );
}
