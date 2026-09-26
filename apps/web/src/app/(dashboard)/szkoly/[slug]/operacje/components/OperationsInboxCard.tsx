import Link from 'next/link';

import { Inbox } from 'lucide-react';

import { EmptyState } from '@/components/EmptyState';
import { ForbiddenState } from '@/components/ForbiddenState';

import { schoolRoutes } from '@/lib/routes';

import { DashboardCardWrapper } from '../../components/DashboardCardWrapper';
import type {
    OperationsInboxItem,
    OperationsInboxResponse,
} from '../lib/schemas';
import { groupOperationsInboxItemsByBucket } from '../lib/schemas';
import { OperationsInboxRow } from './OperationsInboxRow';

const EMPTY_DESCRIPTION = 'Brak spraw operacyjnych wymagających reakcji.';

export const OperationsInboxCard = ({
    items,
    totalCount,
    totalByBucket,
    schoolSlug,
    forbidden = false,
}: {
    /** Preview: the most pressing cases; the full list lives in the tab. */
    items: OperationsInboxItem[];
    /** Every case this member can see, not the length of the preview. */
    totalCount: number;
    totalByBucket: OperationsInboxResponse['totalByBucket'];
    schoolSlug: string;
    /** API 403: the role has no inbox. Never fake an empty list. */
    forbidden?: boolean;
}) => {
    const groups = groupOperationsInboxItemsByBucket(items, totalByBucket);
    const moreCount = Math.max(0, totalCount - items.length);
    const inboxHref = schoolRoutes.operationsTab.format({
        schoolSlug,
        tab: 'skrzynka',
    });

    return (
        <DashboardCardWrapper
            title="Skrzynka spraw operacyjnych"
            description="Zbiorczy widok zaległości i spraw do reakcji"
            icon={Inbox}
            iconColor="red"
            marker
            contentClassName="px-4 pt-2"
        >
            {forbidden ? (
                <ForbiddenState
                    variant="inline"
                    titleAs="h3"
                    description="Skrzynka spraw jest dostępna dla biura i właściciela szkoły. Jeśli jej potrzebujesz, poproś o uprawnienia operacyjne."
                />
            ) : items.length === 0 ? (
                <EmptyState
                    icon={Inbox}
                    title="Brak spraw operacyjnych"
                    description={EMPTY_DESCRIPTION}
                    variant="inline"
                />
            ) : (
                <div className="space-y-4">
                    {groups.map((group) => (
                        <div key={group.bucket} className="space-y-3">
                            <p className="font-heading text-label text-muted-foreground uppercase">
                                {group.label} ({group.count})
                            </p>
                            {group.items.map((item) => (
                                <OperationsInboxRow
                                    key={item.id}
                                    item={item}
                                    schoolSlug={schoolSlug}
                                />
                            ))}
                        </div>
                    ))}

                    <Link
                        href={inboxHref}
                        // The last thing in the card and the way out of it, so
                        // it gets a thumb's height on a phone.
                        className="focus-visible:focus-ring text-primary-text mt-1 flex items-center justify-center rounded-md text-center text-sm font-bold max-sm:min-h-11"
                    >
                        {moreCount > 0
                            ? `+${moreCount} więcej spraw, otwórz skrzynkę`
                            : 'Otwórz skrzynkę spraw'}
                    </Link>
                </div>
            )}
        </DashboardCardWrapper>
    );
};
