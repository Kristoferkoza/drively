'use client';

import type { CSSProperties, ReactNode } from 'react';

import { CalendarDays, Clock3, Info, UserRound } from 'lucide-react';

import { Badge } from '@/components/ui/badge';
import {
    Sheet,
    SheetContent,
    SheetDescription,
    SheetFooter,
    SheetHeader,
    SheetTitle,
    SheetTrigger,
} from '@/components/ui/sheet';

import { cn } from '@/lib/cn';

import type {
    ScheduleCalendarEventDetail,
    ScheduleCalendarEventMode,
    ScheduleCalendarEventSummary,
} from '../types';

const getBadgeVariant = (event: ScheduleCalendarEventSummary) => {
    switch (event.tone) {
        case 'primary':
            return 'pending';
        case 'success':
            return 'success';
        case 'warning':
            return 'warning';
        case 'destructive':
            return 'destructive';
        case 'secondary':
            return 'secondary';
        case 'info':
        case 'muted':
            return 'default';
    }
};

interface ScheduleCalendarEventDisclosureProps {
    event: ScheduleCalendarEventSummary;
    mode: ScheduleCalendarEventMode;
    details: readonly ScheduleCalendarEventDetail[];
    children?: ReactNode;
    className?: string;
    style?: CSSProperties;
    title?: string;
}

/**
 * Opens a drawer-like details panel for one calendar event.
 *
 * Timeline rectangles are intentionally compact and can become very narrow on
 * laptops and tablets. Rendering every detail directly inside the rectangle
 * makes text overlap and forces aggressive truncation. This client component
 * keeps the timeline card minimal, then exposes the complete event information
 * inside a bottom sheet that behaves like a drawer on small and large screens.
 */
export const ScheduleCalendarEventDisclosure = ({
    event,
    mode,
    details,
    children,
    className,
    style,
    title,
}: ScheduleCalendarEventDisclosureProps) => (
    <Sheet>
        <SheetTrigger asChild>
            <button
                type="button"
                className={cn(
                    'group text-left transition focus-visible:ring-2 focus-visible:ring-ring focus-visible:ring-offset-2 focus-visible:outline-hidden',
                    className,
                )}
                style={style}
                title={title}
                aria-label={`Otwórz szczegóły: ${event.startTime}-${event.endTime}, ${event.title}`}
            >
                <span className="block min-w-0">
                    <span
                        className={cn(
                            'block font-bold tracking-tight',
                            mode === 'absolute' ? 'text-xs' : 'text-sm',
                        )}
                    >
                        {event.startTime}-{event.endTime}
                    </span>
                    <span
                        className={cn(
                            'block truncate font-bold',
                            mode === 'absolute' ? 'text-xs' : 'text-sm',
                        )}
                    >
                        {event.title}
                    </span>
                    {mode === 'list' && event.subtitle ? (
                        <span className="mt-1 block line-clamp-2 text-xs opacity-80">
                            {event.subtitle}
                        </span>
                    ) : null}
                    {event.statusLabel ? (
                        <span
                            className={cn(
                                'mt-1 block truncate text-xs opacity-80',
                                mode === 'absolute' && 'sr-only',
                            )}
                        >
                            {event.statusLabel}
                        </span>
                    ) : null}
                </span>
            </button>
        </SheetTrigger>
        <SheetContent
            side="bottom"
            className="mx-auto max-h-[88vh] w-full max-w-2xl overflow-y-auto rounded-t-3xl px-4 pb-5 sm:px-6"
        >
            <SheetHeader className="pr-10">
                <div className="flex flex-wrap items-center gap-2">
                    {event.statusLabel ? (
                        <Badge
                            variant={getBadgeVariant(event)}
                            showIcon={false}
                        >
                            {event.statusLabel}
                        </Badge>
                    ) : null}
                    <Badge variant="secondary" showIcon={false}>
                        {event.startTime}-{event.endTime}
                    </Badge>
                </div>
                <SheetTitle>{event.title}</SheetTitle>
                {event.subtitle ? (
                    <SheetDescription>{event.subtitle}</SheetDescription>
                ) : null}
            </SheetHeader>

            <div className="grid gap-3 py-4">
                <div className="grid gap-2 rounded-2xl border bg-muted/30 p-3 text-sm">
                    <div className="flex items-start gap-2">
                        <Clock3
                            className="mt-0.5 size-4 shrink-0 text-muted-foreground"
                            aria-hidden="true"
                        />
                        <div>
                            <p className="font-bold">Godzina</p>
                            <p className="text-muted-foreground">
                                {event.startTime}-{event.endTime}
                            </p>
                        </div>
                    </div>
                    <div className="flex items-start gap-2">
                        <CalendarDays
                            className="mt-0.5 size-4 shrink-0 text-muted-foreground"
                            aria-hidden="true"
                        />
                        <div>
                            <p className="font-bold">Dzień</p>
                            <p className="text-muted-foreground">
                                {event.date}
                            </p>
                        </div>
                    </div>
                    {event.instructorName ? (
                        <div className="flex items-start gap-2">
                            <UserRound
                                className="mt-0.5 size-4 shrink-0 text-muted-foreground"
                                aria-hidden="true"
                            />
                            <div>
                                <p className="font-bold">Instruktor</p>
                                <p className="text-muted-foreground">
                                    {event.instructorName}
                                </p>
                            </div>
                        </div>
                    ) : null}
                </div>

                {details.length > 0 ? (
                    <dl className="grid gap-2 rounded-2xl border p-3 text-sm">
                        {details.map((detail) => (
                            <div
                                key={`${detail.label}-${detail.value}`}
                                className="grid gap-0.5"
                            >
                                <dt className="font-bold">{detail.label}</dt>
                                <dd className="text-muted-foreground break-words">
                                    {detail.value}
                                </dd>
                            </div>
                        ))}
                    </dl>
                ) : null}

                {event.note ? (
                    <div className="flex gap-2 rounded-2xl border p-3 text-sm">
                        <Info
                            className="mt-0.5 size-4 shrink-0 text-muted-foreground"
                            aria-hidden="true"
                        />
                        <div>
                            <p className="font-bold">Notatka</p>
                            <p className="text-muted-foreground break-words">
                                {event.note}
                            </p>
                        </div>
                    </div>
                ) : null}
            </div>

            {children ? (
                <SheetFooter className="border-t px-0 pt-4 pb-0">
                    {children}
                </SheetFooter>
            ) : null}
        </SheetContent>
    </Sheet>
);
