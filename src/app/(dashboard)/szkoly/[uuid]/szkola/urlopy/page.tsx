import { redirect } from 'next/navigation';

import { schoolRoutes } from '@/lib/routes';
import { privatePageMetadata } from '@/lib/seo/metadata';

export const metadata = privatePageMetadata(
    'Urlopy i nieobecności',
    'Planuj urlopy, nieobecności i ograniczenia dostępności zespołu szkoły.',
);
const VacationsRedirectPage = async ({
    params,
}: {
    params: Promise<{ uuid: string }>;
}) => {
    const { uuid } = await params;
    redirect(`${schoolRoutes.mySchedule.format({ schoolUuid: uuid })}#urlopy`);
};

export default VacationsRedirectPage;
