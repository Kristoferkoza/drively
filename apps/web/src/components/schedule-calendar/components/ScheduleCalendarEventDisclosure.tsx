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
    Drawer,
    DrawerContent,
    DrawerDescription,
    DrawerFooter,
    DrawerHeader,
    DrawerTitle,
    DrawerTrigger,
} from '@/components/ui/drawer';

import { cn } from '@/lib/cn';

import {
    handleScheduleCalendarCreateShortcut,
    handleScheduleCalendarKeyboardNavigation,
    scheduleCalendarCreateShortcutAriaKey,
} from '../keyboard';
import { getScheduleCalendarEventKindLabelVisibilityClassName } from '../styles';
import { parseScheduleTimeToMinutes } from '../time';
import type {
    ScheduleCalendarEventDetail,
    ScheduleCalendarEventMode,
    ScheduleCalendarEventSummary,
} from '../types';

const getInlineTimeClassName = (event: ScheduleCalendarEventSummary): string =>
    event.tone === 'primary' ||
    event.tone === 'secondary' ||
    event.tone === 'success'
        ? 'bg-white/20 text-white'
        : 'bg-white/70 text-current ring-1 ring-black/5';

const getInlineKindClassName = (event: ScheduleCalendarEventSummary): string =>
    event.tone === 'primary' ||
    event.tone === 'secondary' ||
    event.tone === 'success'
        ? 'bg-black/15 text-white ring-1 ring-white/15'
        : 'bg-white/80 text-current ring-1 ring-black/5';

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
export interface ScheduleCalendarDisclosureInteractionProps {
    onPointerDown: (e: PointerEvent<HTMLElement>) => void;
    onPointerMove: (e: PointerEvent<HTMLElement>) => void;
    onPointerUp: (e: PointerEvent<HTMLElement>) => void;
    onPointerCancel: (e: PointerEvent<HTMLElement>) => void;
}

interface ScheduleCalendarEventDisclosureProps {
    event: ScheduleCalendarEventSummary;
    mode: ScheduleCalendarEventMode;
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
     * `children` - which render in the details drawer footer - these overlay the
     * card itself.
     */
    overlay?: ReactNode;
    /**
     * Called before the drawer opens. When this returns `true` the open is
     * suppressed - used to prevent the drawer from opening right after a drag.
     */
    suppressOpen?: () => boolean;
}

/**
 * Opens a Drawer with full details for one calendar event.
 *
 * Timeline rectangles are intentionally compact and can become very narrow on
 * laptops and tablets. Rendering every detail directly inside the rectangle
 * makes text overlap and forces aggressive truncation. This client component
 * keeps the timeline card minimal, then exposes the complete event information
 * inside a Drawer optimized for bottom-up inspection on mobile screens.
 *
 * The scroll container is intentionally placed inside the drawer content, not
 * on the Vaul content element itself. Vaul measures and animates the outer
 * content node, so adding overflow directly there can create a tall empty
 * scroll area even when the event details are short.
 */
export const ScheduleCalendarEventDisclosure = ({
    event,
    mode,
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
        // Blokuj otwieranie szuflady bezpośrednio po przeciągnięciu.
        if (nextOpen && suppressOpen?.()) return;
        setOpen(nextOpen);
    };

    return (
        <Drawer open={open} onOpenChange={handleOpenChange}>
            <DrawerTrigger asChild>
                <button
                    type="button"
                    className={cn(
                        'group focus-visible:ring-ring text-left transition focus-visible:ring-2 focus-visible:ring-offset-2 focus-visible:outline-hidden',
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
                                'text-xxs pointer-events-none absolute top-1 right-1 z-10 inline-flex items-center rounded-sm px-1 py-0.5 leading-none font-bold ring-1',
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
                        <span className="flex min-w-0 items-center gap-1">
                            <span
                                className={cn(
                                    'inline-flex max-w-full shrink-0 items-center rounded-md px-1.5 py-0.5 font-bold tracking-tight',
                                    getInlineTimeClassName(event),
                                    mode === 'absolute'
                                        ? 'text-xxs'
                                        : 'text-xs',
                                )}
                            >
                                {event.startTime}-{event.endTime}
                            </span>
                            {event.kindLabel ? (
                                <span
                                    className={cn(
                                        'max-w-full min-w-0 items-center rounded-md px-1.5 py-0.5 font-bold tracking-tight',
                                        getScheduleCalendarEventKindLabelVisibilityClassName(
                                            mode,
                                        ),
                                        getInlineKindClassName(event),
                                        mode === 'absolute'
                                            ? 'text-xxs'
                                            : 'text-xs',
                                    )}
                                >
                                    <span className="truncate">
                                        {event.kindLabel}
                                    </span>
                                </span>
                            ) : null}
                        </span>
                        <span
                            className={cn(
                                'block truncate leading-tight font-bold',
                                mode === 'absolute' ? 'text-xs' : 'text-sm',
                            )}
                        >
                            {event.title}
                        </span>
                        {mode === 'list' && event.subtitle ? (
                            <span className="line-clamp-2 block text-xs opacity-80">
                                {event.subtitle}
                            </span>
                        ) : null}
                        {event.statusLabel ? (
                            <span
                                className={cn(
                                    'text-xxs block truncate opacity-80',
                                    mode === 'absolute' && 'sr-only',
                                )}
                            >
                                {event.statusLabel}
                            </span>
                        ) : null}
                    </span>
                    {overlay}
                </button>
            </DrawerTrigger>
            <DrawerContent className="mx-auto w-full max-w-2xl overflow-hidden px-0">
                <div className="max-h-[calc(80vh-2rem)] overflow-y-auto overscroll-contain px-4 pb-5 sm:px-6">
                    <DrawerHeader className="px-0 text-left">
                        <div className="flex flex-wrap items-center gap-2">
                            {event.kindLabel ? (
                                <Badge variant="default" showIcon={false}>
                                    {event.kindLabel}
                                </Badge>
                            ) : null}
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
                        <DrawerTitle>{event.title}</DrawerTitle>
                        {event.subtitle ? (
                            <DrawerDescription>
                                {event.subtitle}
                            </DrawerDescription>
                        ) : null}
                    </DrawerHeader>

                    <div className="grid gap-3 py-4">
                        <div className="grid gap-2 rounded-md border border-blue-600/10 bg-blue-600/10 p-3 text-sm shadow-xs">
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
                            {event.instructorName ? (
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
                            ) : null}
                        </div>

                        {details.length > 0 ? (
                            <dl className="bg-card grid gap-2 rounded-md border p-3 text-sm shadow-xs">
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
                        ) : null}

                        {event.note ? (
                            <div className="bg-card flex gap-2 rounded-md border p-3 text-sm shadow-xs">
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
                        ) : null}
                    </div>

                    {children ? (
                        <DrawerFooter className="border-t px-0 pt-4 pb-0">
                            {children}
                        </DrawerFooter>
                    ) : null}
                </div>
            </DrawerContent>
        </Drawer>
    );
};
