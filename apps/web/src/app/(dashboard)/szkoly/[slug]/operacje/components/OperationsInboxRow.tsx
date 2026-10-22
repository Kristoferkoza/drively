import Link from 'next/link';

import type { LucideIcon } from 'lucide-react';

import { DateTime } from '@/components/time/DateTime';
import { Badge } from '@/components/ui/badge';
import { Button } from '@/components/ui/button';

import { formatCountPl } from '@/utils/pluralize-pl';

import { getOperationsInboxEvent } from '../lib/operations-inbox-events';
import {
    getDaysPastDue,
    getOperationsInboxPeopleLabels,
    getOperationsInboxWaitingLabel,
    showsUrgentBadge,
} from '../lib/operations-inbox-params';
import type { OperationsInboxItem } from '../lib/schemas';
import { OperationsInboxAssignAction } from './OperationsInboxAssignAction';

/** Square wash tile holding the case-type glyph. */
const OperationsInboxTypeIcon = ({ icon: Icon }: { icon: LucideIcon }) => (
    <span
        className="text-info-text flex size-8 shrink-0 items-center justify-center rounded-md bg-blue-600/10"
        aria-hidden="true"
    >
        <Icon className="size-4" />
    </span>
);

// A missed deadline promotes the call to action to the primary button, so red
// and weight both mean this one is actually late.
export const OperationsInboxRow = ({
    item,
    schoolSlug,
}: {
    item: OperationsInboxItem;
    schoolSlug: string;
}) => {
    const event = getOperationsInboxEvent(item.eventType);
    const href = event.href?.(item, schoolSlug);
    const isOverdue = item.bucket === 'OVERDUE';
    const lessonDay = event.datedByLesson ? item.stateSince : null;
    const now = new Date();
    const waitingLabel = getOperationsInboxWaitingLabel(item, now);
    const daysLate = getDaysPastDue(item.dueAt, now);
    const lateSuffix =
        daysLate > 0
            ? ` · ${formatCountPl(daysLate, { one: 'dzień', few: 'dni', many: 'dni' })} po terminie`
            : '';

    const people = getOperationsInboxPeopleLabels(item);

    return (
        <div className="bg-muted/50 space-y-3 rounded-md px-4 py-3">
            <div className="flex flex-col gap-3 sm:flex-row sm:items-start sm:justify-between">
                <div className="flex min-w-0 gap-3">
                    <OperationsInboxTypeIcon icon={event.icon} />
                    <div className="min-w-0 space-y-1">
                        <p className="truncate text-sm font-bold">
                            {item.title}
                        </p>
                        <p className="text-muted-foreground text-xs">
                            {people.length > 0 && (
                                <span className="wrap-break-word">
                                    {people.join(' · ')}
                                    {' · '}
                                </span>
                            )}
                            <span className="tabular-nums">
                                {lessonDay ? (
                                    <>
                                        Jazda z{' '}
                                        <DateTime
                                            date={lessonDay}
                                            format="date"
                                        />
                                        {lateSuffix}
                                    </>
                                ) : waitingLabel ? (
                                    waitingLabel
                                ) : item.dueAt ? (
                                    <>
                                        Termin:{' '}
                                        <DateTime
                                            date={item.dueAt}
                                            format={
                                                item.dueDateOnly
                                                    ? 'date'
                                                    : 'datetime'
                                            }
                                        />
                                        {lateSuffix}
                                    </>
                                ) : (
                                    'Bez terminu'
                                )}
                            </span>
                        </p>
                    </div>
                </div>

                {/* Urgency gets a word, not only a tint and an aria-hidden glyph (DESIGN.md §5). */}
                {showsUrgentBadge(item) && (
                    <Badge variant="destructive" className="w-fit shrink-0">
                        Pilne
                    </Badge>
                )}
            </div>

            {event.quickAction ? (
                <OperationsInboxAssignAction
                    item={item}
                    schoolSlug={schoolSlug}
                    quickAction={event.quickAction}
                />
            ) : href ? (
                <Button
                    asChild
                    size="sm"
                    variant={isOverdue ? 'default' : 'outline'}
                    className="w-full sm:w-auto"
                >
                    <Link href={href}>{event.actionLabel}</Link>
                </Button>
            ) : null}
        </div>
    );
};
