'use client';

import type { ReactNode, RefObject, SubmitEventHandler } from 'react';

import { Save } from 'lucide-react';
import type { FieldPath, FieldValues, UseFormReturn } from 'react-hook-form';

import { Button } from '@/components/ui/button';
import { Card, CardContent } from '@/components/ui/card';
import { Form } from '@/components/ui/form';

import { SettingsFormNotice } from './SettingsFormNotice';

/** Every section posts to the same action, so the school and the section are hidden fields. */
interface SchoolSettingsFormValues {
    schoolSlug: string;
    section: string;
}

/** No heading of its own: the settings page above already names the section. */
interface SchoolSettingsFormCardProps<
    TFieldValues extends FieldValues & SchoolSettingsFormValues,
> {
    schoolSlug: string;
    section: string;
    canEdit: boolean;
    pending: boolean;
    submitLabel: string;
    form: UseFormReturn<TFieldValues>;
    formRef: RefObject<HTMLFormElement | null>;
    handleSubmit: SubmitEventHandler<HTMLFormElement>;
    children: ReactNode;
}

export const SchoolSettingsFormCard = <
    TFieldValues extends FieldValues & SchoolSettingsFormValues,
>({
    schoolSlug,
    section,
    canEdit,
    pending,
    submitLabel,
    form,
    formRef,
    handleSubmit,
    children,
}: SchoolSettingsFormCardProps<TFieldValues>) => (
    <Card>
        <CardContent>
            <Form {...form}>
                <form
                    method="post"
                    ref={formRef}
                    onSubmit={handleSubmit}
                    className="space-y-6"
                    noValidate
                >
                    <input
                        type="hidden"
                        value={schoolSlug}
                        {...form.register(
                            'schoolSlug' as FieldPath<TFieldValues>,
                        )}
                    />
                    <input
                        type="hidden"
                        value={section}
                        {...form.register('section' as FieldPath<TFieldValues>)}
                    />

                    <SettingsFormNotice canEdit={canEdit} />

                    {children}

                    <div className="flex sm:justify-end">
                        <Button
                            type="submit"
                            className="w-full sm:w-auto"
                            icon={Save}
                            loading={pending}
                            disabled={!canEdit}
                        >
                            {submitLabel}
                        </Button>
                    </div>
                </form>
            </Form>
        </CardContent>
    </Card>
);
