'use client';

import Link from 'next/link';

import { Check } from 'lucide-react';

import type { DrivingLesson } from '@/lib/lesson/schemas';
import { schoolRoutes } from '@/lib/routes';

import { completeLessonAction } from '../../lib/actions/lesson';
import { LessonOutcomeDialog } from './LessonOutcomeDialog';
import {
    formatLessonActionSubject,
    type MenuOpenedDialog,
} from './lesson-action-dialog';

interface CompleteLessonButtonProps {
    schoolSlug: string;
    lesson: DrivingLesson;
    triggerClassName?: string;
    menu?: MenuOpenedDialog;
}

export const CompleteLessonButton = ({
    schoolSlug,
    lesson,
    triggerClassName,
    menu,
}: CompleteLessonButtonProps) => (
    <LessonOutcomeDialog
        menu={menu}
        schoolSlug={schoolSlug}
        lessonUuid={lesson.uuid}
        lessonLabel={formatLessonActionSubject(lesson)}
        triggerClassName={triggerClassName}
        idPrefix="completion-note"
        trigger={{ icon: Check, variant: 'success', label: 'Zakończ' }}
        title="Zakończ jazdę"
        description={
            <>
                Godziny praktyki zostaną zaliczone kursantowi, a jazda trafi do
                dokumentacji. Powstanie karta zajęć, która czeka na podpis
                instruktora i kursanta w zakładce{' '}
                <Link
                    href={schoolRoutes.lessonTab.format({
                        schoolSlug,
                        tab: 'do-uzupelnienia',
                    })}
                    className="text-primary-text underline"
                >
                    Do uzupełnienia
                </Link>
                . Tego nie cofniesz z panelu. Notatka po jeździe będzie widoczna
                w historii lekcji i na karcie kursanta.
            </>
        }
        fieldLabel="Notatka po jeździe"
        placeholder="Np. przećwiczono parkowanie równoległe, do powtórzenia obserwacja lusterek."
        confirm={{
            icon: Check,
            variant: 'success',
            label: 'Zakończ jazdę',
            pendingLabel: 'Kończenie...',
        }}
        successMessage="Jazda zakończona. Karta zajęć czeka na podpis instruktora i kursanta."
        successLink={{
            label: 'Do uzupełnienia',
            href: schoolRoutes.lessonTab.format({
                schoolSlug,
                tab: 'do-uzupelnienia',
            }),
        }}
        errorMessage="Nie udało się oznaczyć lekcji jako zakończonej."
        action={completeLessonAction}
    />
);
