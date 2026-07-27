import Link from 'next/link';

import { UserRoundCheck, UserRoundCog } from 'lucide-react';

import { IconText } from '@/components/IconText';
import { DateTime } from '@/components/time/DateTime';
import { Badge } from '@/components/ui/badge';

import { cn } from '@/lib/cn';

import type { OperationsInboxItem } from '../lib/operationsInboxSchemas';
import {
    getOperationsInboxBadgeVariant,
    getOperationsInboxEventTypeLabel,
    getOperationsInboxItemHref,
} from '../lib/operationsInboxSchemas';
import { OperationsInboxAssignAction } from './OperationsInboxAssignAction';

/** One inbox row, shared by the dashboard card and the full list. */
export const OperationsInboxRow = ({
    item,
    schoolSlug,
}: {
    item: OperationsInboxItem;
    schoolSlug: string;
}) => {
    const href = getOperationsInboxItemHref(item, schoolSlug);
    const quickAction =
        item.eventType === 'STUDENT_WAITING_FOR_INSTRUCTOR' ||
        item.eventType === 'STUDENT_WITHOUT_FIRST_LESSON' ? (
            <OperationsInboxAssignAction item={item} schoolSlug={schoolSlug} />
        ) : null;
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
                    {/* Urgency used to live only in the badge tint, and the
                        glyph that came with it is aria-hidden — so a screen
                        reader heard nothing and a colour-blind user saw one
                        chip. It gets a word (DESIGN.md §5). */}
                    {item.urgent && (
                        <Badge variant="destructive" className="w-fit">
                            Pilne
                        </Badge>
                    )}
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

    if (quickAction) {
        return (
            <div className="bg-muted/50 space-y-3 rounded-md px-4 py-3">
                <div className="flex flex-col gap-3 sm:flex-row sm:items-start sm:justify-between">
                    <div className="min-w-0 space-y-1">
                        <p className="truncate text-sm font-bold">
                            {item.title}
                        </p>
                        {item.student && (
                            <IconText
                                icon={UserRoundCheck}
                                iconClassName="size-3"
                                className="text-muted-foreground truncate text-xs"
                            >
                                Kursant: {item.student.name}
                            </IconText>
                        )}
                        {item.instructor && (
                            <IconText
                                icon={UserRoundCog}
                                iconClassName="size-3"
                                className="text-muted-foreground truncate text-xs"
                            >
                                {item.eventType ===
                                'STUDENT_WAITING_FOR_INSTRUCTOR'
                                    ? 'Preferowany: '
                                    : 'Instruktor: '}
                                {item.instructor.name}
                            </IconText>
                        )}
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
                                <>
                                    Czeka od{' '}
                                    <DateTime date={item.dueAt} format="date" />
                                </>
                            ) : (
                                'Bez terminu'
                            )}
                        </p>
                    </div>
                </div>
                {quickAction}
            </div>
        );
    }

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
