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
    const previewRef = useRef<DragPreview | null>(null);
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
            // Brak faktycznej zmiany (upuszczono w tym samym miejscu po
            // przyciągnięciu do siatki) - nie otwieraj dialogu potwierdzenia.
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
        // Podgląd na żywo: docelowe (przyciągnięte do siatki) godziny w trakcie
        // gestu, zanim użytkownik puści. Pozwala karcie pokazać, gdzie wyląduje.
        previewDraft:
            preview !== null ? buildDraft(preview.deltaPx, preview.kind) : null,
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
