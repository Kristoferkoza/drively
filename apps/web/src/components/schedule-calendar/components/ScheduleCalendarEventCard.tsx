import type { ReactNode } from 'react';

import { TriangleAlertIcon } from 'lucide-react';

import { cn } from '@/lib/cn';

import {
    getScheduleCalendarEventCollisionDescription,
    getScheduleCalendarEventCollisionLabel,
    type ScheduleCalendarEventCollisionLayout,
} from '../layout';
import {
    getScheduleCalendarEventAccentClassName,
    getScheduleCalendarEventClassName,
    getScheduleCalendarEventCollisionIndicatorClassName,
    getScheduleCalendarEventCollisionStyle,
    getScheduleCalendarEventPatternClassName,
    getScheduleCalendarEventPlacementClassName,
} from '../styles';
import {
    getScheduleCalendarEventHeight,
    getScheduleCalendarEventTop,
} from '../time';
import type {
    ScheduleCalendarEvent,
    ScheduleCalendarEventDetail,
    ScheduleCalendarEventDraft,
    ScheduleCalendarEventMode,
} from '../types';
import { useScheduleCalendarEventDrag } from '../useScheduleCalendarEventDrag';
import {
    getDefaultScheduleCalendarEventDetails,
    getScheduleCalendarEventSummary,
} from '../utils';
import { ScheduleCalendarEventDisclosure } from './ScheduleCalendarEventDisclosure';

const getScheduleCalendarEventCardTitle = (
    event: ScheduleCalendarEvent,
): string => {
    const kindLabelPart = event.kindLabel ? `${event.kindLabel} · ` : '';

    return `${event.startTime}-${event.endTime} · ${kindLabelPart}${event.title}`;
};

type DragReturn = ReturnType<typeof useScheduleCalendarEventDrag>;

/**
 * Eight-pixel bar for resizing the event card.
 *
 * Stops propagation so that pressing the handle does not simultaneously
 * trigger the move handler on the parent element.
 */
const ResizeHandle = ({
    edge,
    drag,
}: {
    edge: 'start' | 'end';
    drag: DragReturn;
}) => {
    const handlers = drag.startResizeHandlers(edge);

    return (
        <span
            aria-hidden="true"
            className={cn(
                'absolute inset-x-0 z-20 flex h-3 touch-none items-center justify-center',
                'cursor-ns-resize',
                edge === 'start' ? 'top-0' : 'bottom-0',
            )}
            onPointerDown={(e) => {
                e.stopPropagation();
                handlers.onPointerDown(e);
            }}
            onPointerMove={(e) => {
                e.stopPropagation();
                handlers.onPointerMove(e);
            }}
            onPointerUp={(e) => {
                e.stopPropagation();
                handlers.onPointerUp(e);
            }}
            onPointerCancel={(e) => {
                e.stopPropagation();
                handlers.onPointerCancel(e);
            }}
        >
            {/* Visible handle: appears on hover so that resizing is
                discoverable. */}
            <span className="h-1 w-8 rounded-full bg-current opacity-0 transition-opacity group-hover:opacity-70" />
        </span>
    );
};

interface ScheduleCalendarEventCardProps<
    TEvent extends ScheduleCalendarEvent = ScheduleCalendarEvent,
> {
    event: TEvent;
    mode: ScheduleCalendarEventMode;
    details?: readonly ScheduleCalendarEventDetail[];
    actions?: ReactNode;
    collisionLayout?: ScheduleCalendarEventCollisionLayout<TEvent>;
    /** True when the staff viewer may drag or resize this event. */
    isEditable?: boolean;
    /** Called on pointer-up after a drag or resize completes. */
    onDraftChange?: (draft: ScheduleCalendarEventDraft) => void;
}

/**
 * Renders a compact clickable calendar event.
 *
 * Foreground events show time and title in the timeline. Background events keep
 * the same clickable surface for accessibility and details, but hide inline text
 * in absolute timeline mode so availability ranges do not compete with concrete
 * lessons, slots or unavailable blocks rendered above them.
 *
 * When `isEditable` and `onDraftChange` are both provided (and `mode` is
 * `'absolute'`), the card gains a pointer-capture drag layer for move and
 * resize. All other render paths are byte-for-byte identical to the previous
 * implementation.
 */
export const ScheduleCalendarEventCard = <
    TEvent extends ScheduleCalendarEvent = ScheduleCalendarEvent,
>({
    event,
    mode,
    details = getDefaultScheduleCalendarEventDetails(event),
    actions,
    collisionLayout,
    isEditable,
    onDraftChange,
}: ScheduleCalendarEventCardProps<TEvent>) => {
    // The hook is called unconditionally, per the React rules of hooks.
    // Handlers are attached to the DOM only when dragEnabled === true.
    const drag = useScheduleCalendarEventDrag({
        event,
        onDraftChange: onDraftChange ?? (() => {}),
    });

    const dragEnabled =
        mode === 'absolute' &&
        isEditable === true &&
        onDraftChange !== undefined;

    // During the gesture the card reflects the target (grid-snapped) times
    // live, so the user sees where it will land before releasing.
    const previewDraft = dragEnabled ? drag.previewDraft : null;
    const isDragging = dragEnabled && drag.isDragging;
    const positionEvent = previewDraft
        ? {
              ...event,
              startTime: previewDraft.newStartTime,
              endTime: previewDraft.newEndTime,
          }
        : event;

    const collisionStyle = collisionLayout
        ? getScheduleCalendarEventCollisionStyle(collisionLayout)
        : undefined;
    const style =
        mode === 'absolute'
            ? {
                  top: `${getScheduleCalendarEventTop(positionEvent)}%`,
                  height: `${getScheduleCalendarEventHeight(positionEvent)}%`,
                  ...collisionStyle,
                  ...(isDragging ? { zIndex: 40 } : {}),
              }
            : undefined;
    const collisionLabel = collisionLayout
        ? getScheduleCalendarEventCollisionLabel(collisionLayout)
        : undefined;
    const collisionDescription = collisionLayout
        ? getScheduleCalendarEventCollisionDescription(collisionLayout)
        : undefined;
    const isBackground =
        event.visualRole === 'background' ||
        event.visualRole === 'background-overlay';

    return (
        <ScheduleCalendarEventDisclosure
            event={getScheduleCalendarEventSummary(event)}
            mode={mode}
            details={details}
            className={cn(
                // No hover lift and no backdrop blur on timeline cards: the
                // hover signal is the border colour alone, so a dense week does
                // not jitter under the pointer (design mockup 02-kalendarz).
                'hover:border-primary-text overflow-hidden rounded-md border p-2 transition-[border-color]',
                getScheduleCalendarEventClassName(event),
                getScheduleCalendarEventPatternClassName(event.pattern),
                // The tone is the left border itself, not a bar drawn inside the
                // card: the bar needed padding to clear it and ate a strip of a
                // column that is already narrow (owner, 2026-07-29).
                !isBackground &&
                    cn(
                        'border-l-4',
                        getScheduleCalendarEventAccentClassName(event),
                    ),
                mode === 'absolute'
                    ? cn(
                          'absolute min-h-10',
                          getScheduleCalendarEventPlacementClassName(event),
                          // pt-5 makes room for the collision indicator,
                          // which already appears with two entries. A conflict
                          // also carries a red border and an alert icon, so the
                          // clash never rests on the split layout alone.
                          collisionLayout?.isColliding && 'border-red-600 pt-5',
                          // A crowded slot used to cast a shadow, which is
                          // elevation used as hierarchy inside the page flow
                          // (DESIGN.md §5 calls that a defect, not a variant).
                          // Nothing is lost: crowding already shows the
                          // collision indicator the padding above makes room
                          // for, and a real conflict adds a red border and an
                          // alert icon on top of it.
                      )
                    : 'block min-h-0 w-full',
                dragEnabled && 'cursor-grab touch-none select-none',
                isDragging && 'ring-primary cursor-grabbing shadow-lg ring-2',
            )}
            style={style}
            title={getScheduleCalendarEventCardTitle(event)}
            hideInlineContent={mode === 'absolute' && isBackground}
            inlineIndicator={
                collisionLabel ? (
                    <>
                        <TriangleAlertIcon
                            className="size-3 shrink-0"
                            aria-hidden="true"
                        />
                        {collisionLabel}
                    </>
                ) : undefined
            }
            inlineIndicatorClassName={cn(
                'gap-1',
                getScheduleCalendarEventCollisionIndicatorClassName(event),
            )}
            ariaDescription={collisionDescription}
            interactionProps={dragEnabled ? drag.moveHandlers : undefined}
            suppressOpen={dragEnabled ? drag.draggedRecently : undefined}
            overlay={
                dragEnabled ? (
                    <>
                        {/* Resize handle - top */}
                        <ResizeHandle edge="start" drag={drag} />
                        {/* Resize handle - bottom */}
                        <ResizeHandle edge="end" drag={drag} />
                        {previewDraft ? (
                            <span
                                aria-hidden="true"
                                className="text-xxs bg-foreground/90 text-background pointer-events-none absolute top-1 left-1/2 z-30 -translate-x-1/2 rounded-md px-1.5 py-0.5 font-bold whitespace-nowrap"
                            >
                                {previewDraft.newStartTime}-
                                {previewDraft.newEndTime}
                            </span>
                        ) : null}
                    </>
                ) : undefined
            }
        >
            {actions}
        </ScheduleCalendarEventDisclosure>
    );
};
