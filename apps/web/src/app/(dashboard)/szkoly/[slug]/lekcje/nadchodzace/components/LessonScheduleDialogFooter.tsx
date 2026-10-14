'use client';

import { NoticeBox } from '@/components/NoticeBox';
import { Button } from '@/components/ui/button';
import { DialogFooter } from '@/components/ui/dialog';
import { Spinner } from '@/components/ui/spinner';

interface LessonScheduleDialogFooterProps {
    canSubmit: boolean;
    formState: {
        pending: boolean;
        /** `needsAvailability`: the backend refused the slot as outside the instructor's availability. */
        state: { needsAvailability?: boolean };
        form: {
            setValue: (name: 'extendAvailability', value: boolean) => void;
        };
        handleSubmit: () => unknown;
    };
    noticeDescription: string;
    extendLabel: string;
    submitLabel: string;
}

// The same recovery the calendar's drag-to-reschedule offers: add a one-off
// availability and save anyway, instead of a dead end.
export const LessonScheduleDialogFooter = ({
    canSubmit,
    formState: { pending, state, form, handleSubmit },
    noticeDescription,
    extendLabel,
    submitLabel,
}: LessonScheduleDialogFooterProps) => {
    const needsAvailability = state.needsAvailability === true;
    const extendAvailability = () => {
        form.setValue('extendAvailability', true);
        void handleSubmit();
    };

    return (
        <>
            {needsAvailability && (
                <NoticeBox
                    variant="warning"
                    size="sm"
                    title="Termin poza dostępnością instruktora"
                    description={noticeDescription}
                />
            )}
            <DialogFooter sticky>
                {needsAvailability && (
                    <Button
                        type="button"
                        variant="outline"
                        disabled={!canSubmit || pending}
                        onClick={extendAvailability}
                    >
                        {pending && <Spinner />}
                        {extendLabel}
                    </Button>
                )}
                <Button type="submit" disabled={!canSubmit} loading={pending}>
                    {submitLabel}
                </Button>
            </DialogFooter>
        </>
    );
};
