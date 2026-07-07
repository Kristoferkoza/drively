import { redirect } from 'next/navigation';

import { privatePageMetadata } from '@/lib/seo/metadata';

import { getDefaultSchoolProfileAreaHref } from '../_shared/lib/schoolAreaNavigation';
import { getSchoolAccessOrNotFound } from '../lib/access';

export const metadata = privatePageMetadata(
    'Ustawienia szkoły',
    'Zarządzaj profilem szkoły, godzinami pracy, ogłoszeniami i preferencjami.',
);
export default async function SchoolProfilePage({
    params,
}: {
    params: Promise<{ uuid: string }>;
}) {
    const { uuid } = await params;
    const { schoolDetails } = await getSchoolAccessOrNotFound(uuid);

    redirect(getDefaultSchoolProfileAreaHref(uuid, schoolDetails.permissions));
}
