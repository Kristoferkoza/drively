'use client';

import type { ReactNode, RefObject, SubmitEventHandler } from 'react';

import { Save } from 'lucide-react';
import type { FieldValues, UseFormReturn } from 'react-hook-form';

import { Button } from '@/components/ui/button';
import { Card, CardContent } from '@/components/ui/card';
import { Form } from '@/components/ui/form';

import { SettingsFormNotice } from './SettingsFormNotice';

/** Every section posts to the same action, so each form carries the school and the section in its values. */
interface SchoolSettingsFormValues {
    schoolSlug: string;
    section: string;
}

/** No heading of its own: the settings page above already names the section. */
interface SchoolSettingsFormCardProps<
    TFieldValues extends FieldValues & SchoolSettingsFormValues,
> {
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
