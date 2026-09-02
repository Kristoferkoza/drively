'use client';

import { Check } from 'lucide-react';

import { completeLessonAction } from '../../lib/lesson-actions';
import { LessonOutcomeDialog } from './LessonOutcomeDialog';

interface CompleteLessonButtonProps {
    schoolSlug: string;
    lessonUuid: string;
    triggerClassName?: string;
}

export const CompleteLessonButton = ({
    schoolSlug,
    lessonUuid,
    triggerClassName,
}: CompleteLessonButtonProps) => (
    <LessonOutcomeDialog
        schoolSlug={schoolSlug}
        lessonUuid={lessonUuid}
        triggerClassName={triggerClassName}
        idPrefix="completion-note"
        trigger={{ icon: Check, variant: 'success', label: 'Zakończ' }}
        title="Zakończ jazdę"
        description="Godziny praktyki zostaną zaliczone kursantowi, a jazda trafi do dokumentacji. Tego nie cofniesz z panelu. Notatka po jeździe będzie widoczna w historii lekcji i na karcie kursanta."
        fieldLabel="Notatka po jeździe"
        placeholder="Np. przećwiczono parkowanie równoległe, do powtórzenia obserwacja lusterek."
        confirm={{
            icon: Check,
            variant: 'success',
            label: 'Zakończ jazdę',
            pendingLabel: 'Kończenie...',
        }}
        successMessage="Lekcja została oznaczona jako zakończona."
        errorMessage="Nie udało się oznaczyć lekcji jako zakończonej."
        action={completeLessonAction}
    />
);
