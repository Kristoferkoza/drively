'use client';

import { useCallback, useRef, useState } from 'react';

import { buildMoveDraft, buildResizeDraft } from './drag';
import type {
    ScheduleCalendarEvent,
    ScheduleCalendarEventDraft,
} from './types';

const TOUCH_LONG_PRESS_MS = 400;
const CLICK_DRAG_THRESHOLD_PX = 4;

type DragKind = { mode: 'move' } | { mode: 'resize'; edge: 'start' | 'end' };

interface UseEventDragArgs<TEvent extends ScheduleCalendarEvent> {
    event: TEvent;
    onDraftChange: (draft: ScheduleCalendarEventDraft<TEvent>) => void;
}

interface DragPreview {
    deltaPx: number;
    kind: DragKind;
}

export const useScheduleCalendarEventDrag = <
    TEvent extends ScheduleCalendarEvent,
>({
    event,
    onDraftChange,
}: UseEventDragArgs<TEvent>) => {
    const [preview, setPreview] = useState<DragPreview | null>(null);
    const previewRef = useRef<DragPreview | null>(null);
    const originYRef = useRef(0);
    const movedRef = useRef(false);
    const longPressTimerRef = useRef<ReturnType<typeof setTimeout> | null>(
        null,
    );
    const activeRef = useRef(false);

    const buildDraft = useCallback(
        (
            deltaPx: number,
            kind: DragKind,
        ): ScheduleCalendarEventDraft<TEvent> =>
            kind.mode === 'move'
                ? buildMoveDraft(event, deltaPx)
                : buildResizeDraft(event, kind.edge, deltaPx),
        [event],
    );

    const start = useCallback(
        (kind: DragKind) => (pointerEvent: React.PointerEvent<HTMLElement>) => {
            // Left mouse button only; touch is handled by long-press below.
            if (
                pointerEvent.pointerType === 'mouse' &&
                pointerEvent.button !== 0
            ) {
                return;
            }
            const target = pointerEvent.currentTarget;
            originYRef.current = pointerEvent.clientY;
            movedRef.current = false;

            const begin = () => {
                activeRef.current = true;
                target.setPointerCapture(pointerEvent.pointerId);
                const initial = { deltaPx: 0, kind };
                previewRef.current = initial;
                setPreview(initial);
            };

            if (pointerEvent.pointerType === 'touch') {
                longPressTimerRef.current = setTimeout(
                    begin,
                    TOUCH_LONG_PRESS_MS,
                );
            } else {
                begin();
            }
        },
        [],
    );

    const move = useCallback(
        (pointerEvent: React.PointerEvent<HTMLElement>) => {
            if (!activeRef.current) return;
            const deltaPx = pointerEvent.clientY - originYRef.current;
            if (Math.abs(deltaPx) > CLICK_DRAG_THRESHOLD_PX) {
                movedRef.current = true;
            }
            setPreview((current) => {
                if (!current) return current;
                const next = { ...current, deltaPx };
                previewRef.current = next;
                return next;
            });
        },
        [],
    );

    const end = useCallback(
        (pointerEvent: React.PointerEvent<HTMLElement>) => {
            if (longPressTimerRef.current) {
                clearTimeout(longPressTimerRef.current);
                longPressTimerRef.current = null;
            }
            const snapshot = previewRef.current;
            activeRef.current = false;
            previewRef.current = null;
            setPreview(null);
            if (!snapshot || !movedRef.current) return;
            const draft = buildDraft(snapshot.deltaPx, snapshot.kind);
            // No actual change (dropped in the same place after snapping to
            // the grid) - do not open the confirmation dialog.
            if (
                draft.newStartTime === event.startTime &&
                draft.newEndTime === event.endTime
            ) {
                return;
            }
            pointerEvent.preventDefault();
            pointerEvent.stopPropagation();
            onDraftChange(draft);
        },
        [buildDraft, event.startTime, event.endTime, onDraftChange],
    );

    return {
        isDragging: preview !== null,
        // Live preview: the target (grid-snapped) times during the gesture,
        // before the user releases. Lets the card show where it will land.
        previewDraft:
            preview !== null ? buildDraft(preview.deltaPx, preview.kind) : null,
        // Click guard: after a drag the card should not open the drawer.
        draggedRecently: () => movedRef.current,
        moveHandlers: {
            onPointerDown: start({ mode: 'move' }),
            onPointerMove: move,
            onPointerUp: end,
            onPointerCancel: end,
        },
        startResizeHandlers: (edge: 'start' | 'end') => ({
            onPointerDown: start({ mode: 'resize', edge }),
            onPointerMove: move,
            onPointerUp: end,
            onPointerCancel: end,
        }),
    };
};
