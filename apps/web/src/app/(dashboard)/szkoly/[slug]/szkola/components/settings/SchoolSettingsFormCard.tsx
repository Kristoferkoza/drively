'use client';

import type { FormEventHandler, ReactNode, RefObject } from 'react';

import { Save } from 'lucide-react';
import type { FieldPath, FieldValues, UseFormReturn } from 'react-hook-form';

import { Button } from '@/components/ui/button';
import { Card, CardContent } from '@/components/ui/card';
import { Form } from '@/components/ui/form';

import { SettingsFormNotice } from './SettingsFormNotice';

/**
 * Every school settings section posts to the same action, so every one of them
 * carries the school it belongs to and the section it is. Those two fields are
 * hidden because the form states them, not the person filling it in.
 */
interface SchoolSettingsFormValues {
    schoolSlug: string;
    section: string;
}

/**
 * The card carries no heading of its own. The settings page above it already
 * names the section, with the same words the tab the reader clicked uses, so a
 * title here printed that name a second time and a description here said the
 * page description over again in different words.
 */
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
    handleSubmit: FormEventHandler<HTMLFormElement>;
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
