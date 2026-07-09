import type { ReactNode } from 'react';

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
 * Ośmiopikselowy pasek do zmiany rozmiaru karty zdarzenia.
 *
 * Zatrzymuje propagację, aby kliknięcie uchwytu nie uruchamiało
 * jednocześnie handlera przesunięcia (move) na elemencie nadrzędnym.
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
            {/* Widoczny uchwyt: pojawia się po najechaniu, żeby zmiana rozmiaru
                była odkrywalna. */}
            <span className="h-1 w-8 rounded-full bg-current opacity-0 shadow-sm transition-opacity group-hover:opacity-70" />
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
    // Wywołanie hooka jest bezwarunkowe zgodnie z zasadami hooków React.
    // Handlery są podpinane do DOM tylko gdy dragEnabled === true.
    const drag = useScheduleCalendarEventDrag({
        event,
        onDraftChange: onDraftChange ?? (() => {}),
    });

    const dragEnabled =
        mode === 'absolute' &&
        isEditable === true &&
        onDraftChange !== undefined;

    // Podczas gestu karta odzwierciedla docelowe (przyciągnięte do siatki)
    // godziny na żywo, więc użytkownik widzi, gdzie wyląduje, zanim puści.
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
                'overflow-hidden rounded-md border p-2 shadow-xs backdrop-blur-sm transition-[border-color,box-shadow,transform] hover:-translate-y-0.5 hover:shadow-md',
                getScheduleCalendarEventClassName(event),
                !isBackground &&
                    cn(
                        'relative pl-3 before:absolute before:inset-y-2 before:left-1.5 before:w-1 before:rounded-sm',
                        getScheduleCalendarEventAccentClassName(event),
                    ),
                mode === 'absolute'
                    ? cn(
                          'absolute min-h-10',
                          getScheduleCalendarEventPlacementClassName(event),
                          collisionLayout?.isColliding && 'shadow-md',
                          collisionLayout?.isCrowded && 'pt-5 shadow-lg',
                      )
                    : 'block min-h-0 w-full',
                dragEnabled && 'cursor-grab touch-none select-none',
                isDragging &&
                    'ring-primary cursor-grabbing shadow-lg ring-2 hover:translate-y-0',
            )}
            style={style}
            title={getScheduleCalendarEventCardTitle(event)}
            hideInlineContent={mode === 'absolute' && isBackground}
            inlineIndicator={collisionLabel}
            inlineIndicatorClassName={getScheduleCalendarEventCollisionIndicatorClassName(
                event,
            )}
            ariaDescription={collisionDescription}
            interactionProps={dragEnabled ? drag.moveHandlers : undefined}
            suppressOpen={dragEnabled ? drag.draggedRecently : undefined}
            overlay={
                dragEnabled ? (
                    <>
                        {/* Uchwyt zmiany rozmiaru - góra */}
                        <ResizeHandle edge="start" drag={drag} />
                        {/* Uchwyt zmiany rozmiaru - dół */}
                        <ResizeHandle edge="end" drag={drag} />
                        {previewDraft ? (
                            <span
                                aria-hidden="true"
                                className="text-xxs bg-foreground/90 text-background pointer-events-none absolute top-1 left-1/2 z-30 -translate-x-1/2 rounded-md px-1.5 py-0.5 font-bold whitespace-nowrap shadow-sm"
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
