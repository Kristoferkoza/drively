'use client';

import type { ReactNode } from 'react';

import type { ScheduleCalendarEventDraft } from '@/components/schedule-calendar';
import { Button } from '@/components/ui/button';
import {
    Dialog,
    DialogContent,
    DialogDescription,
    DialogFooter,
    DialogHeader,
    DialogTitle,
} from '@/components/ui/dialog';

interface DragConfirmDialogProps {
    title: ReactNode;
    description: ReactNode;
    draft: ScheduleCalendarEventDraft;
    pending: boolean;
    onClose: () => void;
    /** Extra content between the time change and the buttons. */
    children?: ReactNode;
    /** Confirming buttons, rendered after the shared cancel button. */
    actions: ReactNode;
}

/**
 * Frame shared by every calendar drag/resize confirmation: the same dialog
 * shell, the same "current time to new time" line and the same cancel button.
 * Each caller brings its own copy and its own confirming buttons.
 */
export const DragConfirmDialog = ({
    title,
    description,
    draft,
    pending,
    onClose,
    children,
    actions,
}: DragConfirmDialogProps) => (
    <Dialog open onOpenChange={(open) => (!open ? onClose() : undefined)}>
        <DialogContent>
            <DialogHeader>
                <DialogTitle>{title}</DialogTitle>
                <DialogDescription>{description}</DialogDescription>
            </DialogHeader>

            <div className="text-sm">
                <p className="font-bold">{draft.event.title}</p>
                <p className="text-muted-foreground">
                    {draft.event.startTime}-{draft.event.endTime}
                    {' → '}
                    <span className="text-foreground font-bold">
                        {draft.newStartTime}-{draft.newEndTime}
                    </span>
                </p>
            </div>

            {children}

            <DialogFooter>
                <Button variant="outline" onClick={onClose} disabled={pending}>
                    Anuluj
                </Button>
                {actions}
            </DialogFooter>
        </DialogContent>
    </Dialog>
);
