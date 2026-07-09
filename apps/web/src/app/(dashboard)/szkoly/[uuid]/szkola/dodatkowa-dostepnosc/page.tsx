import { redirect } from 'next/navigation';

import { schoolRoutes } from '@/lib/routes';
import { privatePageMetadata } from '@/lib/seo/metadata';

export const metadata = privatePageMetadata(
    'Dodatkowa dostępność',
    'Dodawaj wyjątki, dodatkowe terminy i zmiany dostępności szkoły.',
);
const ExtraAvailabilityRedirectPage = async ({
    params,
}: {
    params: Promise<{ uuid: string }>;
}) => {
    const { uuid } = await params;
    redirect(
        `${schoolRoutes.mySchedule.format({ schoolUuid: uuid })}#dodatkowe-terminy`,
    );
};

export default ExtraAvailabilityRedirectPage;
