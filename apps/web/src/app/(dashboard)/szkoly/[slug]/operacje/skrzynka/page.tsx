import { notFound } from 'next/navigation';

import { ForbiddenState } from '@/components/ForbiddenState';

import { resolvePageSize } from '@/lib/pagination';
import { privatePageMetadata } from '@/lib/seo/metadata';
import { isForbidden } from '@/server';

import { canAccessOperationsHub } from '../../_shared/lib/schoolAreaNavigation';
import { getSchoolAccessOrNotFound } from '../../lib/access';
import { getSchoolOperationsInbox } from '../../lib/api';
import { OperationsInboxList } from '../components/OperationsInboxList';
import {
    parseOperationsInboxBucketFilter,
    parseOperationsInboxUrgentFilter,
} from '../lib/operationsInboxParams';

export const metadata = privatePageMetadata(
    'Skrzynka spraw',
    'Przeglądaj wszystkie sprawy operacyjne szkoły i filtruj je po terminie i priorytecie.',
);

const SchoolOperationsInboxPage = async ({
    params,
    searchParams,
}: {
    params: Promise<{ slug: string }>;
    searchParams: Promise<Record<string, string | string[] | undefined>>;
}) => {
    const [{ slug }, query] = await Promise.all([params, searchParams]);
    const { schoolDetails } = await getSchoolAccessOrNotFound(slug);

    if (!canAccessOperationsHub(schoolDetails)) notFound();

    // Page size comes from the URL, as in every other list in the product. The
    // hardcoded 25 disagreed with the pagination footer, which derives its
    // range from the query param: the footer claimed a range of ten under
    // twenty-five rows, and the size selector had no effect at all.
    const pageIndex = Math.max(Number(query.strona) || 1, 1) - 1;
    const pageSize = resolvePageSize(Number(query.rozmiarStrony) || 0);
    const bucket = parseOperationsInboxBucketFilter(
        typeof query.termin === 'string' ? query.termin : undefined,
    );
    const urgent = parseOperationsInboxUrgentFilter(
        typeof query.priorytet === 'string' ? query.priorytet : undefined,
    );

    const inbox = await getSchoolOperationsInbox(slug, {
        bucket,
        urgent,
        limit: pageSize,
        offset: pageIndex * pageSize,
    });

    if (isForbidden(inbox)) {
        return (
            <ForbiddenState description="Skrzynka spraw jest dostępna dla biura i właściciela szkoły. Jeśli jej potrzebujesz, poproś o uprawnienia operacyjne." />
        );
    }
    if (!inbox) notFound();

    return (
        <div className="space-y-4">
            {/* The sibling tabs (zadania, zgloszenia, ksiazka ewidencji) all
                open with a title and a line of context; this one opened
                straight into the list, so the heading outline had a hole in
                it and the tab never named itself. */}
            <div className="space-y-1">
                <h2 className="font-heading text-lg font-bold">
                    Skrzynka spraw
                </h2>
                <p className="text-muted-foreground text-sm">
                    Wszystko, co produkt potrafi wyliczyć z danych szkoły —
                    posortowane po tym, co pali się najbardziej.
                </p>
            </div>

            <OperationsInboxList
                schoolSlug={slug}
                items={inbox.items}
                totalCount={inbox.totalCount}
                counts={inbox.counts}
            />
        </div>
    );
};

export default SchoolOperationsInboxPage;
