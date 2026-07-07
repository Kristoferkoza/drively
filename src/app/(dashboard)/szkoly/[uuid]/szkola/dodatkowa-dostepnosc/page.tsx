import { redirect } from 'next/navigation';

import { schoolRoutes } from '@/lib/routes';
import { privatePageMetadata } from '@/lib/seo/metadata';

export const metadata = privatePageMetadata(
    'Dodatkowa dostępność',
    'Dodawaj wyjątki, dodatkowe terminy i zmiany dostępności szkoły.',
);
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
