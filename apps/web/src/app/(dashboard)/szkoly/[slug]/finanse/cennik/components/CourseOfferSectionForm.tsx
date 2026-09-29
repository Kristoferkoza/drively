'use client';

import type { ReactNode, RefObject, SubmitEventHandler } from 'react';

import { Save } from 'lucide-react';
import type { FieldPath, FieldValues, UseFormReturn } from 'react-hook-form';

import { Button } from '@/components/ui/button';
import {
    Card,
    CardContent,
    CardDescription,
    CardHeader,
    CardTitle,
} from '@/components/ui/card';
import { Form } from '@/components/ui/form';

interface OfferPageFormValues {
    schoolSlug: string;
    offerUuid: string;
}

interface CourseOfferSectionFormProps<
    TFieldValues extends FieldValues & OfferPageFormValues,
    TTransformed extends FieldValues,
> {
    title: string;
    description: string;
    canEdit: boolean;
    pending: boolean;
    submitLabel: string;
    form: UseFormReturn<TFieldValues, unknown, TTransformed>;
    formRef: RefObject<HTMLFormElement | null>;
    handleSubmit: SubmitEventHandler<HTMLFormElement>;
    children: ReactNode;
}

// One part of an offer, saved on its own: each form sends only its fields.
export const CourseOfferSectionForm = <
    TFieldValues extends FieldValues & OfferPageFormValues,
    TTransformed extends FieldValues,
>({
    title,
    description,
    canEdit,
    pending,
    submitLabel,
    form,
    formRef,
    handleSubmit,
    children,
}: CourseOfferSectionFormProps<TFieldValues, TTransformed>) => (
    <Card>
        <CardHeader>
            <CardTitle>{title}</CardTitle>
            <CardDescription>{description}</CardDescription>
        </CardHeader>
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
                        {...form.register(
                            'schoolSlug' as FieldPath<TFieldValues>,
                        )}
                    />
                    <input
                        type="hidden"
                        {...form.register(
                            'offerUuid' as FieldPath<TFieldValues>,
                        )}
                    />

                    <fieldset disabled={!canEdit || pending}>
                        {children}
                    </fieldset>

                    {canEdit && (
                        <div className="flex sm:justify-end">
                            <Button
                                type="submit"
                                className="w-full sm:w-auto"
                                icon={Save}
                                loading={pending}
                            >
                                {submitLabel}
                            </Button>
                        </div>
                    )}
                </form>
            </Form>
        </CardContent>
    </Card>
);
