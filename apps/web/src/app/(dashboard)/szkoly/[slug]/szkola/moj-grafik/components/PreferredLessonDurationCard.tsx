'use client';

import { Clock, Save } from 'lucide-react';

import { SingleSelectFormField } from '@/components/form-fields';
import { Button } from '@/components/ui/button';
import { Card, CardContent, CardHeader, CardTitle } from '@/components/ui/card';
import { Form } from '@/components/ui/form';

import { useFormStateToast } from '@/hooks/use-form-state-toast';
import { useHookFormActionState } from '@/hooks/use-hook-form-action-state';
import {
    getPreferredLessonDurationLabel,
    preferredLessonDurationOptions,
    type PreferredLessonDurationMinutes,
} from '@/lib/lesson/preferred-lesson-duration';

import { updateInstructorPreferredLessonDurationAction } from '../../../lib/actions';
import { preferredLessonDurationFormSchema } from '../lib/schemas';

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
    const { form, formRef, handleSubmit, state, pending } =
        useHookFormActionState({
            action: updateInstructorPreferredLessonDurationAction,
            schema: preferredLessonDurationFormSchema,
            defaultFormValues: {
                schoolSlug,
                instructorUuid,
                preferredLessonDurationMinutes: defaultValue,
            },
        });

    useFormStateToast(state);

    const durationMinutes = form.watch('preferredLessonDurationMinutes');
    const hasChanged = durationMinutes !== defaultValue;
    const currentLabel = getPreferredLessonDurationLabel(
        preferredLessonDurationMinutes,
    );

    return (
        <Card>
            <CardHeader>
                <CardTitle as="h3">Ustawienia generatora slotów</CardTitle>
                <p className="text-muted-foreground text-sm">
                    Wybierz najczęściej używaną długość jazdy. Generator slotów
                    rezerwacyjnych użyje jej jako domyślnej wartości w
                    podglądzie.
                </p>
            </CardHeader>
            <CardContent>
                <Form {...form}>
                    <form
                        method="post"
                        ref={formRef}
                        onSubmit={handleSubmit}
                        className="space-y-4"
                        noValidate
                    >
                        <div className="grid gap-4 md:grid-cols-[minmax(0,1fr)_auto] md:items-end">
                            <SingleSelectFormField
                                control={form.control}
                                name="preferredLessonDurationMinutes"
                                label="Preferowana długość zajęć"
                                options={preferredLessonDurationOptions}
                                showClearOption={false}
                                required
                            />

                            <Button
                                type="submit"
                                icon={Save}
                                loading={pending}
                                disabled={!hasChanged}
                                className="w-full md:w-auto"
                            >
                                Zapisz ustawienie
                            </Button>
                        </div>

                        <div className="bg-muted/40 flex items-start gap-3 rounded-md border px-4 py-3 text-sm">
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
                </Form>
            </CardContent>
        </Card>
    );
};
