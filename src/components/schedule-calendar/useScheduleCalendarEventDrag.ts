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

interface UseEventDragArgs {
    event: ScheduleCalendarEvent;
    onDraftChange: (draft: ScheduleCalendarEventDraft) => void;
}

interface DragPreview {
    deltaPx: number;
    kind: DragKind;
}

export const useScheduleCalendarEventDrag = ({
    event,
    onDraftChange,
}: UseEventDragArgs) => {
    const [preview, setPreview] = useState<DragPreview | null>(null);
    const originYRef = useRef(0);
    const movedRef = useRef(false);
    const longPressTimerRef = useRef<ReturnType<typeof setTimeout> | null>(
        null,
    );
    const activeRef = useRef(false);

    const buildDraft = useCallback(
        (deltaPx: number, kind: DragKind): ScheduleCalendarEventDraft =>
            kind.mode === 'move'
                ? buildMoveDraft(event, deltaPx)
                : buildResizeDraft(event, kind.edge, deltaPx),
        [event],
    );

    const start = useCallback(
        (kind: DragKind) => (pointerEvent: React.PointerEvent<HTMLElement>) => {
            // Klawisz lewy myszy tylko; dotyk obsługiwany przez long-press poniżej.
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
                setPreview({ deltaPx: 0, kind });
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
            setPreview((current) =>
                current ? { ...current, deltaPx } : current,
            );
        },
        [],
    );

    const end = useCallback(
        (pointerEvent: React.PointerEvent<HTMLElement>) => {
            if (longPressTimerRef.current) {
                clearTimeout(longPressTimerRef.current);
                longPressTimerRef.current = null;
            }
            const snapshot = preview;
            activeRef.current = false;
            setPreview(null);
            if (!snapshot || !movedRef.current) return;
            pointerEvent.preventDefault();
            pointerEvent.stopPropagation();
            onDraftChange(buildDraft(snapshot.deltaPx, snapshot.kind));
        },
        [preview, buildDraft, onDraftChange],
    );

    return {
        isDragging: preview !== null,
        // Blokada kliknięcia: po przeciągnięciu karta nie powinna otwierać szuflady.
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
