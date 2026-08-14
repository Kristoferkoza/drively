'use client';

import { Check } from 'lucide-react';

import { completeLessonAction } from '../../lib/actions';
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
        description="Dodaj krótką notatkę po jeździe. Będzie widoczna w historii lekcji i na karcie kursanta."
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
