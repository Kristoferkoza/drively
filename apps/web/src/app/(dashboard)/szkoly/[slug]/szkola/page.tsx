import { redirect } from 'next/navigation';

import { privatePageMetadata } from '@/lib/seo/metadata';

import { getSchoolAccessOrNotFound } from '../lib/access';
import { getDefaultSchoolProfileAreaHref } from '../shared/lib/school-area-navigation';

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
