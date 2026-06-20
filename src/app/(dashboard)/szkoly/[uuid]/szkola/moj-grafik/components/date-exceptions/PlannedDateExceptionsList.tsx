'use client';

import { useActionState } from 'react';
import { useRouter } from 'next/navigation';

import { CalendarDays, Clock3, Trash2 } from 'lucide-react';

import { Badge } from '@/components/ui/badge';
import { Button } from '@/components/ui/button';
import {
    Card,
    CardContent,
    CardDescription,
    CardHeader,
    CardTitle,
} from '@/components/ui/card';
import { Spinner } from '@/components/ui/spinner';

import { useFormStateToast } from '@/hooks/useFormStateToast';
import { formatDate } from '@/lib/formatters/date';
import type { FormState } from '@/types/formState';

import type { PlannedDateExceptionSummary } from './dateExceptionPlanning';

interface PlannedDateExceptionsListProps {
    title: string;
    description?: string;
    emptyMessage: string;
    exceptions: PlannedDateExceptionSummary[];
    badgeLabel: string;
    schoolUuid?: string;
    deleteAction?: (state: FormState, formData: FormData) => Promise<FormState>;
    summaryLabel?: (itemsCount: number) => string;
    singleDeleteLabel?: string;
    rangeDeleteLabel?: (daysCount: number) => string;
}

const initialState: FormState = {
    success: false,
};

const getExceptionDateLabel = (exception: PlannedDateExceptionSummary) => {
    if (!exception.dateTo || exception.dateTo === exception.date) {
        return formatDate(exception.date, { long: true });
    }

    return `${formatDate(exception.date, { long: true })} - ${formatDate(
        exception.dateTo,
        { long: true },
    )}`;
};

const getExceptionTimeLabel = (exception: PlannedDateExceptionSummary) => {
    if (exception.from === '00:00' && exception.to === '23:59') {
        return 'Cały dzień';
    }

    return `${exception.from} - ${exception.to}`;
};

const getDefaultSummaryLabel = (itemsCount: number) => {
    if (itemsCount === 1) return '1 wpis';

    return `${itemsCount} wpisów`;
};

const getDeleteLabel = ({
    exception,
    singleDeleteLabel,
    rangeDeleteLabel,
}: {
    exception: PlannedDateExceptionSummary;
    singleDeleteLabel?: string;
    rangeDeleteLabel?: (daysCount: number) => string;
}) => {
    if (exception.daysCount > 1) {
        return rangeDeleteLabel
            ? rangeDeleteLabel(exception.daysCount)
            : `Usuń ${exception.daysCount} dni`;
    }

    return singleDeleteLabel ?? 'Usuń wpis';
};

export const PlannedDateExceptionsList = ({
    title,
    description,
    emptyMessage,
    exceptions,
    badgeLabel,
    schoolUuid,
    deleteAction,
    summaryLabel,
    singleDeleteLabel,
    rangeDeleteLabel,
}: PlannedDateExceptionsListProps) => {
    const router = useRouter();
    const [state, formAction, pending] = useActionState(
        deleteAction ?? (async () => initialState),
        initialState,
    );
    const canDelete = Boolean(deleteAction && schoolUuid);

    useFormStateToast(state, {
        onSuccess: () => router.refresh(),
    });

    return (
        <Card>
            <CardHeader>
                <div className="flex flex-col gap-3 sm:flex-row sm:items-start sm:justify-between">
                    <div className="space-y-1">
                        <CardTitle>{title}</CardTitle>
                        {description && (
                            <CardDescription>{description}</CardDescription>
                        )}
                    </div>
                    <Badge className="w-fit">
                        {summaryLabel
                            ? summaryLabel(exceptions.length)
                            : getDefaultSummaryLabel(exceptions.length)}
                    </Badge>
                </div>
            </CardHeader>
            <CardContent>
                {exceptions.length === 0 ? (
                    <div className="bg-muted/30 text-muted-foreground rounded-xl border border-dashed p-5 text-sm">
                        {emptyMessage}
                    </div>
                ) : (
                    <ul className="divide-y overflow-hidden rounded-xl border">
                        {exceptions.map((exception, index) => {
                            const exceptionUuids = exception.uuids;
                            const canDeleteException =
                                canDelete && exceptionUuids.length > 0;

                            return (
                                <li
                                    key={
                                        exceptionUuids.join('|') ||
                                        `${exception.date}-${exception.dateTo ?? ''}-${exception.from}-${exception.to}-${index}`
                                    }
                                    className="bg-background flex flex-col gap-4 p-4 sm:flex-row sm:items-start sm:justify-between"
                                >
                                    <div className="min-w-0 space-y-2">
                                        <div className="flex flex-wrap items-center gap-2">
                                            <p className="flex min-w-0 items-center gap-2 font-bold">
                                                <CalendarDays
                                                    className="size-4 shrink-0"
                                                    aria-hidden="true"
                                                />
                                                <span className="truncate">
                                                    {getExceptionDateLabel(
                                                        exception,
                                                    )}
                                                </span>
                                            </p>
                                            <Badge className="shrink-0">
                                                {badgeLabel}
                                            </Badge>
                                        </div>

                                        <p className="text-muted-foreground flex items-center gap-2 text-sm">
                                            <Clock3
                                                className="size-4 shrink-0"
                                                aria-hidden="true"
                                            />
                                            {getExceptionTimeLabel(exception)}
                                            {exception.daysCount > 1 && (
                                                <span>
                                                    · {exception.daysCount} dni
                                                    kalendarzowych
                                                </span>
                                            )}
                                        </p>

                                        {exception.note && (
                                            <p className="text-muted-foreground text-sm">
                                                {exception.note}
                                            </p>
                                        )}
                                    </div>

                                    {canDeleteException && (
                                        <form
                                            action={formAction}
                                            className="shrink-0"
                                        >
                                            <input
                                                type="hidden"
                                                name="schoolUuid"
                                                value={schoolUuid}
                                            />
                                            {exceptionUuids.map((uuid) => (
                                                <input
                                                    key={uuid}
                                                    type="hidden"
                                                    name="exceptionUuids"
                                                    value={uuid}
                                                />
                                            ))}
                                            <Button
                                                type="submit"
                                                variant="outline"
                                                size="sm"
                                                className="w-full sm:w-auto"
                                                disabled={pending}
                                            >
                                                {pending ? (
                                                    <Spinner />
                                                ) : (
                                                    <Trash2
                                                        className="size-4 shrink-0"
                                                        aria-hidden="true"
                                                    />
                                                )}
                                                {getDeleteLabel({
                                                    exception,
                                                    singleDeleteLabel,
                                                    rangeDeleteLabel,
                                                })}
                                            </Button>
                                        </form>
                                    )}
                                </li>
                            );
                        })}
                    </ul>
                )}
            </CardContent>
        </Card>
    );
};
