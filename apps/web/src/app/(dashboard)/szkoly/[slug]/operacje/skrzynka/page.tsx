import { notFound } from 'next/navigation';

import { Heading } from '@/components/Heading';

import { resolvePageSize } from '@/lib/pagination';
import { privatePageMetadata } from '@/lib/seo/metadata';
import { isForbidden } from '@/server';

import { getSchoolAccessOrNotFound } from '../../lib/access';
import { getSchoolOperationsInbox } from '../../lib/api/school';
import { SchoolAreaForbidden } from '../../shared/components/SchoolAreaForbidden';
import { OperationsInboxList } from '../components/OperationsInboxList';
import {
    OPERATIONS_INBOX_PAGE_SIZE,
    parseOperationsInboxBucketFilter,
    parseOperationsInboxEventTypeFilter,
    parseOperationsInboxUrgentFilter,
} from '../lib/operations-inbox-params';

export const metadata = privatePageMetadata(
    'Skrzynka spraw',
    'Przeglądaj wszystkie sprawy operacyjne szkoły i filtruj je po terminie, rodzaju i priorytecie.',
);

const SchoolOperationsInboxPage = async ({
    params,
    searchParams,
}: {
    params: Promise<{ slug: string }>;
    searchParams: Promise<Record<string, string | string[] | undefined>>;
}) => {
    const [{ slug }, query] = await Promise.all([params, searchParams]);
    // Membership only. Whether this role reaches the operations module is the
    // layout's answer, and it gives a named denial rather than a 404.
    await getSchoolAccessOrNotFound(slug);

    // Page size comes from the URL, as in every other list. The hardcoded 25
    // disagreed with the pagination footer, which derives its range from the
    // query param, and the size selector had no effect at all.
    const pageIndex = Math.max(Number(query.strona) || 1, 1) - 1;
    const pageSize = resolvePageSize(
        Number(query.rozmiarStrony) || 0,
        OPERATIONS_INBOX_PAGE_SIZE,
    );
    const bucket = parseOperationsInboxBucketFilter(
        typeof query.termin === 'string' ? query.termin : undefined,
    );
    const eventType = parseOperationsInboxEventTypeFilter(
        typeof query.rodzaj === 'string' ? query.rodzaj : undefined,
    );
    const urgent = parseOperationsInboxUrgentFilter(
        typeof query.priorytet === 'string' ? query.priorytet : undefined,
    );

    const inbox = await getSchoolOperationsInbox(slug, {
        bucket,
        eventType,
        urgent,
        limit: pageSize,
        offset: pageIndex * pageSize,
    });

    if (isForbidden(inbox)) {
        return (
            <SchoolAreaForbidden
                schoolSlug={slug}
                denied="section:operations-inbox"
                titleAs="h2"
            />
        );
    }
    if (!inbox) notFound();

    return (
        <div className="space-y-4">
            {/* A title and a line of context like the sibling tabs, so the heading outline has no hole. */}
            <div className="space-y-1">
                <Heading level={2}>Skrzynka spraw</Heading>
                <p className="text-muted-foreground text-sm">
                    Wszystko, co produkt potrafi wyliczyć z danych szkoły,
                    posortowane po tym, co pali się najbardziej.
                </p>
            </div>

            <OperationsInboxList
                schoolSlug={slug}
                items={inbox.items}
                totalCount={inbox.totalCount}
                counts={inbox.counts}
                totalByBucket={inbox.totalByBucket}
            />
        </div>
    );
};

export default SchoolOperationsInboxPage;
