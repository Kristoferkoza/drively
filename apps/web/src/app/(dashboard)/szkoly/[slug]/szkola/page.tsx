import { redirect } from 'next/navigation';

import { privatePageMetadata } from '@/lib/seo/metadata';

import { getDefaultSchoolProfileAreaHref } from '../_shared/lib/schoolAreaNavigation';
import { getSchoolAccessOrNotFound } from '../lib/access';

export const metadata = privatePageMetadata(
    'Ustawienia szkoły',
    'Zarządzaj profilem szkoły, godzinami pracy, ogłoszeniami i preferencjami.',
);
const SchoolProfilePage = async ({
    params,
}: {
    params: Promise<{ slug: string }>;
}) => {
    const { slug } = await params;
    const { schoolDetails } = await getSchoolAccessOrNotFound(slug);

    redirect(getDefaultSchoolProfileAreaHref(slug, schoolDetails));
};

export default SchoolProfilePage;
