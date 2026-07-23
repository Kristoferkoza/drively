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
    params: Promise<{ slug: string }>;
}) => {
    const { slug } = await params;
    redirect(
        `${schoolRoutes.mySchedule.format({ schoolSlug: slug })}#dodatkowe-terminy`,
    );
};

export default ExtraAvailabilityRedirectPage;
