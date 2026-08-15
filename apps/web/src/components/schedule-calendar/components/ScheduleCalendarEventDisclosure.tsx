'use client';

import type {
    CSSProperties,
    KeyboardEvent,
    PointerEvent,
    ReactNode,
} from 'react';
import { useState } from 'react';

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

import {
    handleScheduleCalendarCreateShortcut,
    handleScheduleCalendarKeyboardNavigation,
    scheduleCalendarCreateShortcutAriaKey,
} from '../keyboard';
import { parseScheduleTimeToMinutes } from '../time';
import type {
    ScheduleCalendarEventDetail,
    ScheduleCalendarEventSummary,
} from '../types';

const getEventDisclosureAriaLabel = (
    event: ScheduleCalendarEventSummary,
    ariaDescription?: string,
): string => {
    const kindLabelPrefix = event.kindLabel ? `${event.kindLabel}, ` : '';

    return [
        'Otwórz szczegóły: ',
        `${event.startTime}-${event.endTime}, `,
        kindLabelPrefix,
        event.title,
        ariaDescription ? `. ${ariaDescription}` : '',
    ].join('');
};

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

/** Pointer-event handlers spread onto the disclosure trigger for drag support. */
interface ScheduleCalendarDisclosureInteractionProps {
    onPointerDown: (e: PointerEvent<HTMLElement>) => void;
    onPointerMove: (e: PointerEvent<HTMLElement>) => void;
    onPointerUp: (e: PointerEvent<HTMLElement>) => void;
    onPointerCancel: (e: PointerEvent<HTMLElement>) => void;
}

interface ScheduleCalendarEventDisclosureProps {
    event: ScheduleCalendarEventSummary;
    details: readonly ScheduleCalendarEventDetail[];
    children?: ReactNode;
    className?: string;
    style?: CSSProperties;
    title?: string;
    hideInlineContent?: boolean;
    inlineIndicator?: ReactNode;
    inlineIndicatorClassName?: string;
    ariaDescription?: string;
    /**
     * When provided, these pointer handlers are spread onto the trigger button
     * to support drag-to-move behaviour on editable event cards.
     */
    interactionProps?: ScheduleCalendarDisclosureInteractionProps;
    /**
     * Extra nodes rendered inside the timeline card button (a positioned
     * ancestor), e.g. resize handles or a live drag time badge. Unlike
     * `children` - which render in the details sheet footer - these overlay the
     * card itself.
     */
    overlay?: ReactNode;
    /**
     * Called before the sheet opens. When this returns `true` the open is
     * suppressed - used to prevent the sheet from opening right after a drag.
     */
    suppressOpen?: () => boolean;
}

/**
 * Opens a Sheet with full details for one calendar event.
 *
 * Timeline rectangles are intentionally compact and can become very narrow on
 * laptops and tablets. Rendering every detail directly inside the rectangle
 * makes text overlap and forces aggressive truncation. This client component
 * keeps the timeline card minimal, then exposes the complete event information
 * inside a Sheet optimized for bottom-up inspection on mobile screens.
 *
 * The scroll container sits inside the sheet content rather than on the content
 * element itself, so a short event does not open a tall empty scroll area.
 */
export const ScheduleCalendarEventDisclosure = ({
    event,
    details,
    children,
    className,
    style,
    title,
    hideInlineContent = false,
    inlineIndicator,
    inlineIndicatorClassName,
    ariaDescription,
    interactionProps,
    overlay,
    suppressOpen,
}: ScheduleCalendarEventDisclosureProps) => {
    const [open, setOpen] = useState(false);

    const handleKeyDown = (event: KeyboardEvent<HTMLButtonElement>) => {
        if (handleScheduleCalendarCreateShortcut(event)) return;

        handleScheduleCalendarKeyboardNavigation(event);
    };

    const handleOpenChange = (nextOpen: boolean) => {
        // Block opening the sheet immediately after a drag.
        if (nextOpen && suppressOpen?.()) return;
        setOpen(nextOpen);
    };

    return (
        <Sheet open={open} onOpenChange={handleOpenChange}>
            <SheetTrigger asChild>
                <button
                    type="button"
                    className={cn(
                        'group focus-visible:focus-ring text-left transition',
                        className,
                    )}
                    style={style}
                    title={title}
                    aria-label={getEventDisclosureAriaLabel(
                        event,
                        ariaDescription,
                    )}
                    aria-keyshortcuts={scheduleCalendarCreateShortcutAriaKey}
                    onKeyDown={handleKeyDown}
                    data-schedule-calendar-keyboard-item="true"
                    data-schedule-calendar-keyboard-focus-target="true"
                    data-schedule-calendar-date={event.date}
                    data-schedule-calendar-start-minutes={parseScheduleTimeToMinutes(
                        event.startTime,
                    )}
                    {...interactionProps}
                >
                    {inlineIndicator ? (
                        <span
                            className={cn(
                                'text-xxs pointer-events-none absolute top-1 right-1 z-10 inline-flex items-center rounded-md px-1 py-0.5 leading-none font-bold ring-1',
                                inlineIndicatorClassName,
                            )}
                            aria-hidden="true"
                        >
                            {inlineIndicator}
                        </span>
                    ) : null}
                    <span
                        className={cn(
                            'block min-w-0 space-y-1',
                            hideInlineContent && 'sr-only',
                        )}
                    >
                        {/* Time and kind are plain text, not chips (mockup
                            `docs/design/02-kalendarz.html`). The chips were
                            built for solid cards with white text; on the wash
                            surface the card uses now, a white-on-white pill was
                            unreadable in the light theme and a boxed label
                            inside a boxed card was noise in the dark one. */}
                        <span className="flex min-w-0 items-center gap-1.5">
                            <span
                                className={cn(
                                    'text-xxs shrink-0 font-bold tabular-nums',
                                )}
                            >
                                {event.startTime}-{event.endTime}
                            </span>
                            {event.kindLabel && (
                                <span
                                    className={cn(
                                        'text-xxs inline-flex min-w-0 items-center opacity-70',
                                    )}
                                >
                                    <span className="truncate">
                                        {event.kindLabel}
                                    </span>
                                </span>
                            )}
                        </span>
                        <span
                            className={cn(
                                'block truncate text-xs leading-tight font-bold',
                            )}
                        >
                            {event.title}
                        </span>
                        {event.statusLabel && (
                            <span
                                className={cn(
                                    'text-xxs sr-only block truncate opacity-80',
                                )}
                            >
                                {event.statusLabel}
                            </span>
                        )}
                    </span>
                    {overlay}
                </button>
            </SheetTrigger>
            <SheetContent
                side="bottom"
                className="mx-auto max-h-[80vh] w-full max-w-2xl overflow-hidden px-0"
            >
                <div className="max-h-[calc(80vh-2rem)] overflow-y-auto overscroll-contain px-4 pb-5 sm:px-6">
                    <SheetHeader className="px-0 pr-12 text-left">
                        <div className="flex flex-wrap items-center gap-2">
                            {event.kindLabel && (
                                <Badge variant="default" showIcon={false}>
                                    {event.kindLabel}
                                </Badge>
                            )}
                            {event.statusLabel && (
                                <Badge
                                    variant={getBadgeVariant(event)}
                                    showIcon={false}
                                >
                                    {event.statusLabel}
                                </Badge>
                            )}
                            <Badge variant="secondary" showIcon={false}>
                                {event.startTime}-{event.endTime}
                            </Badge>
                        </div>
                        <SheetTitle>{event.title}</SheetTitle>
                        {event.subtitle && (
                            <SheetDescription>
                                {event.subtitle}
                            </SheetDescription>
                        )}
                    </SheetHeader>

                    <div className="grid gap-3 py-4">
                        <div className="grid gap-2 rounded-md border border-blue-600/10 bg-blue-600/10 p-3 text-sm">
                            <div className="flex items-start gap-2">
                                <Clock3
                                    className="text-muted-foreground mt-0.5 size-4 shrink-0"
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
                                    className="text-muted-foreground mt-0.5 size-4 shrink-0"
                                    aria-hidden="true"
                                />
                                <div>
                                    <p className="font-bold">Dzień</p>
                                    <p className="text-muted-foreground">
                                        {event.date}
                                    </p>
                                </div>
                            </div>
                            {event.instructorName && (
                                <div className="flex items-start gap-2">
                                    <UserRound
                                        className="text-muted-foreground mt-0.5 size-4 shrink-0"
                                        aria-hidden="true"
                                    />
                                    <div>
                                        <p className="font-bold">Instruktor</p>
                                        <p className="text-muted-foreground">
                                            {event.instructorName}
                                        </p>
                                    </div>
                                </div>
                            )}
                        </div>

                        {details.length > 0 && (
                            <dl className="bg-card grid gap-2 rounded-md border p-3 text-sm">
                                {details.map((detail) => (
                                    <div
                                        key={`${detail.label}-${detail.value}`}
                                        className="grid gap-0.5"
                                    >
                                        <dt className="font-bold">
                                            {detail.label}
                                        </dt>
                                        <dd className="text-muted-foreground wrap-break-word">
                                            {detail.value}
                                        </dd>
                                    </div>
                                ))}
                            </dl>
                        )}

                        {event.note && (
                            <div className="bg-card flex gap-2 rounded-md border p-3 text-sm">
                                <Info
                                    className="text-muted-foreground mt-0.5 size-4 shrink-0"
                                    aria-hidden="true"
                                />
                                <div>
                                    <p className="font-bold">Notatka</p>
                                    <p className="text-muted-foreground wrap-break-word">
                                        {event.note}
                                    </p>
                                </div>
                            </div>
                        )}
                    </div>

                    {children ? (
                        <SheetFooter className="border-t px-0 pt-4 pb-0">
                            {children}
                        </SheetFooter>
                    ) : null}
                </div>
            </SheetContent>
        </Sheet>
    );
};
