'use client';

import { useActionState, useState } from 'react';

import { Clock, Save } from 'lucide-react';

import { SingleSelect } from '@/components/select';
import { Button } from '@/components/ui/button';
import { Card, CardContent, CardHeader, CardTitle } from '@/components/ui/card';
import { Spinner } from '@/components/ui/spinner';

import { useFormStateToast } from '@/hooks/useFormStateToast';
import {
    getPreferredLessonDurationLabel,
    preferredLessonDurationOptions,
    type PreferredLessonDurationMinutes,
} from '@/lib/lesson/preferred-lesson-duration';
import type { FormState } from '@/types/formState';

import { updateInstructorPreferredLessonDurationAction } from '../../../lib/availability-actions';

const initialState: FormState = { success: false };

interface PreferredLessonDurationCardProps {
    schoolSlug: string;
    instructorUuid: string;
    preferredLessonDurationMinutes: PreferredLessonDurationMinutes;
}

export const PreferredLessonDurationCard = (
    props: PreferredLessonDurationCardProps,
) => (
    <PreferredLessonDurationCardForm
        key={props.preferredLessonDurationMinutes}
        {...props}
    />
);

const PreferredLessonDurationCardForm = ({
    schoolSlug,
    instructorUuid,
    preferredLessonDurationMinutes,
}: PreferredLessonDurationCardProps) => {
    const defaultValue = String(preferredLessonDurationMinutes);
    const [durationMinutes, setDurationMinutes] = useState(defaultValue);
    const [state, formAction, pending] = useActionState(
        updateInstructorPreferredLessonDurationAction,
        initialState,
    );

    useFormStateToast(state);

    const hasChanged = durationMinutes !== defaultValue;
    const currentLabel = getPreferredLessonDurationLabel(
        preferredLessonDurationMinutes,
    );

    return (
        <Card>
            <CardHeader>
                <CardTitle>Ustawienia generatora slotów</CardTitle>
                <p className="text-muted-foreground text-sm">
                    Wybierz najczęściej używaną długość jazdy. Generator slotów
                    rezerwacyjnych użyje jej jako domyślnej wartości w
                    podglądzie.
                </p>
            </CardHeader>
            <CardContent>
                <form action={formAction} className="space-y-4">
                    <input type="hidden" name="schoolSlug" value={schoolSlug} />
                    <input
                        type="hidden"
                        name="instructorUuid"
                        value={instructorUuid}
                    />
                    <input
                        type="hidden"
                        name="preferredLessonDurationMinutes"
                        value={durationMinutes}
                    />

                    <div className="grid gap-4 md:grid-cols-[minmax(0,1fr)_auto] md:items-end">
                        <SingleSelect
                            label="Preferowana długość zajęć"
                            value={durationMinutes}
                            onValueChange={setDurationMinutes}
                            options={preferredLessonDurationOptions}
                            showClearOption={false}
                            required
                        />

                        <Button
                            type="submit"
                            disabled={pending || !hasChanged}
                            className="w-full md:w-auto"
                        >
                            {pending ? (
                                <Spinner />
                            ) : (
                                <Save className="size-4" aria-hidden="true" />
                            )}
                            Zapisz ustawienie
                        </Button>
                    </div>

                    <div className="bg-muted/40 flex items-start gap-3 rounded-2xl border px-4 py-3 text-sm">
                        <Clock
                            className="text-muted-foreground mt-0.5 size-4 shrink-0"
                            aria-hidden="true"
                        />
                        <div className="space-y-1">
                            <p className="font-bold">
                                Aktualnie generator domyślnie proponuje{' '}
                                {currentLabel}.
                            </p>
                            <p className="text-muted-foreground">
                                Nadal możesz jednorazowo zmienić długość w
                                dialogu generatora przed przygotowaniem
                                podglądu.
                            </p>
                        </div>
                    </div>
                </form>
            </CardContent>
        </Card>
    );
};
