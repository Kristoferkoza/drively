'use client';

import { UserX } from 'lucide-react';

import type { DrivingLesson } from '@/lib/lesson/schemas';

import { markLessonNoShowAction } from '../../lib/actions/lesson';
import { LessonOutcomeDialog } from './LessonOutcomeDialog';
import {
    formatLessonActionSubject,
    type MenuOpenedDialog,
} from './lesson-action-dialog';

interface NoShowLessonButtonProps {
    schoolSlug: string;
    lesson: DrivingLesson;
    triggerClassName?: string;
    menu?: MenuOpenedDialog;
}

export const NoShowLessonButton = ({
    schoolSlug,
    lesson,
    triggerClassName,
    menu,
}: NoShowLessonButtonProps) => (
    <LessonOutcomeDialog
        menu={menu}
        schoolSlug={schoolSlug}
        lessonUuid={lesson.uuid}
        lessonLabel={formatLessonActionSubject(lesson)}
        triggerClassName={triggerClassName}
        idPrefix="no-show-note"
        trigger={{ icon: UserX, variant: 'outline', label: 'Nieobecność' }}
        title="Oznacz nieobecność"
        description="Jazda zostanie zamknięta jako nieodbyta z winy kursanta. Tego nie cofniesz z panelu. Notatka będzie widoczna w historii lekcji i na karcie kursanta."
        fieldLabel="Notatka"
        placeholder="Np. kursant nie pojawił się na miejscu startu i nie odebrał telefonu."
        confirm={{
            icon: UserX,
            variant: 'destructive',
            label: 'Oznacz nieobecność',
            pendingLabel: 'Oznaczanie...',
        }}
        successMessage="Nieobecność została oznaczona."
        errorMessage="Nie udało się oznaczyć nieobecności."
        action={markLessonNoShowAction}
    />
);
