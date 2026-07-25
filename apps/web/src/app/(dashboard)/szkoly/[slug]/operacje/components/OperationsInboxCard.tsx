import Link from 'next/link';

import { Inbox } from 'lucide-react';

import { EmptyState } from '@/components/EmptyState';
import { ForbiddenState } from '@/components/ForbiddenState';

import { schoolRoutes } from '@/lib/routes';

import { DashboardCardWrapper } from '../../components/DashboardCardWrapper';
import type { OperationsInboxItem } from '../lib/operationsInboxSchemas';
import { groupOperationsInboxItemsByBucket } from '../lib/operationsInboxSchemas';
import { OperationsInboxRow } from './OperationsInboxRow';

const EMPTY_DESCRIPTION = 'Brak spraw operacyjnych wymagających reakcji.';

export const OperationsInboxCard = ({
    items,
    totalCount,
    schoolSlug,
    forbidden = false,
}: {
    /** Podgląd — pierwsze sprawy według pilności; pełna lista żyje w zakładce. */
    items: OperationsInboxItem[];
    /** Wszystkie sprawy, jakie widzi ten pracownik — nie długość podglądu. */
    totalCount: number;
    schoolSlug: string;
    /** 403 z API — rola nie obejmuje skrzynki; nie udajemy pustej listy. */
    forbidden?: boolean;
}) => {
    const groups = groupOperationsInboxItemsByBucket(items);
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
                                {group.label} ({group.items.length})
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
                        className="focus-ring text-primary-text mt-1 block rounded-md text-center text-sm font-bold"
                    >
                        {moreCount > 0
                            ? `+${moreCount} więcej spraw — otwórz skrzynkę`
                            : 'Otwórz skrzynkę spraw'}
                    </Link>
                </div>
            )}
        </DashboardCardWrapper>
    );
};
