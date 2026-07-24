import Link from 'next/link';

import { Inbox, UserRoundCheck, UserRoundCog } from 'lucide-react';

import { EmptyState } from '@/components/EmptyState';
import { ForbiddenState } from '@/components/ForbiddenState';
import { IconText } from '@/components/IconText';
import { DateTime } from '@/components/time/DateTime';
import { Badge } from '@/components/ui/badge';

import { cn } from '@/lib/cn';

import { DashboardCardWrapper } from '../../components/DashboardCardWrapper';
import type { OperationsInboxItem } from '../lib/operationsInboxSchemas';
import {
    getOperationsInboxBadgeVariant,
    getOperationsInboxEventTypeLabel,
    getOperationsInboxItemHref,
    groupOperationsInboxItemsByBucket,
} from '../lib/operationsInboxSchemas';

const OPERATIONS_INBOX_LIMIT = 6;
const EMPTY_DESCRIPTION = 'Brak spraw operacyjnych wymagających reakcji.';

const OperationsInboxRow = ({
    item,
    schoolSlug,
}: {
    item: OperationsInboxItem;
    schoolSlug: string;
}) => {
    const href = getOperationsInboxItemHref(item, schoolSlug);
    const row = (
        <div
            className={cn(
                'bg-muted/50 rounded-md px-4 py-3',
                href && 'hover:bg-muted transition-colors',
            )}
        >
            <div className="flex flex-col gap-3 sm:flex-row sm:items-start sm:justify-between">
                <div className="min-w-0 space-y-2">
                    <div className="space-y-1">
                        <p className="truncate text-sm font-bold">
                            {item.title}
                        </p>
                        <p className="text-muted-foreground truncate text-xs">
                            {getOperationsInboxEventTypeLabel(item.eventType)}
                        </p>
                    </div>

                    <div className="text-muted-foreground space-y-1 text-xs">
                        {item.student && (
                            <IconText
                                icon={UserRoundCheck}
                                iconClassName="size-3"
                                className="truncate"
                            >
                                Kursant: {item.student.name}
                            </IconText>
                        )}

                        {item.instructor && (
                            <IconText
                                icon={UserRoundCog}
                                iconClassName="size-3"
                                className="truncate"
                            >
                                Instruktor: {item.instructor.name}
                            </IconText>
                        )}

                        {item.owner && (
                            <IconText
                                icon={UserRoundCog}
                                iconClassName="size-3"
                                className="truncate"
                            >
                                Odpowiedzialny: {item.owner.name}
                            </IconText>
                        )}
                    </div>
                </div>

                <div className="flex shrink-0 flex-col items-start gap-2 sm:items-end">
                    <Badge
                        variant={getOperationsInboxBadgeVariant(item)}
                        className="w-fit"
                    >
                        {getOperationsInboxEventTypeLabel(item.eventType)}
                    </Badge>
                    <p className="text-muted-foreground text-xs">
                        {item.dueAt ? (
                            <DateTime date={item.dueAt} format="datetime" />
                        ) : (
                            'Bez terminu'
                        )}
                    </p>
                </div>
            </div>
        </div>
    );

    if (!href) return row;

    return (
        <Link
            href={href}
            className="focus-ring block rounded-md"
            aria-label={`${item.title} — przejdź do kontekstu sprawy`}
        >
            {row}
        </Link>
    );
};

export const OperationsInboxCard = ({
    items,
    schoolSlug,
    forbidden = false,
}: {
    items: OperationsInboxItem[];
    schoolSlug: string;
    /** 403 z API — rola nie obejmuje skrzynki; nie udajemy pustej listy. */
    forbidden?: boolean;
}) => {
    const visibleItems = groupOperationsInboxItemsByBucket(items)
        .flatMap((group) => group.items)
        .slice(0, OPERATIONS_INBOX_LIMIT);

    const visibleGroups = groupOperationsInboxItemsByBucket(visibleItems);
    const moreCount = Math.max(0, items.length - visibleItems.length);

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
            ) : visibleItems.length === 0 ? (
                <EmptyState
                    icon={Inbox}
                    title="Brak spraw operacyjnych"
                    description={EMPTY_DESCRIPTION}
                    variant="inline"
                />
            ) : (
                <div className="space-y-4">
                    {visibleGroups.map((group) => (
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

                    {moreCount > 0 && (
                        <p className="text-primary-text mt-1 text-center text-sm font-bold">
                            +{moreCount} więcej spraw
                        </p>
                    )}
                </div>
            )}
        </DashboardCardWrapper>
    );
};
