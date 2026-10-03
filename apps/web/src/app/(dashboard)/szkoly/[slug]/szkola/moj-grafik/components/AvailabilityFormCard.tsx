import type { ReactNode, RefObject, SubmitEventHandler } from 'react';

import type { FieldValues, UseFormReturn } from 'react-hook-form';

import { Card, CardContent, CardHeader, CardTitle } from '@/components/ui/card';
import { Form } from '@/components/ui/form';

interface AvailabilityFormCardProps<TFieldValues extends FieldValues> {
    title: string;
    description: string;
    form: UseFormReturn<TFieldValues>;
    formRef: RefObject<HTMLFormElement | null>;
    handleSubmit: SubmitEventHandler<HTMLFormElement>;
    children: ReactNode;
}

export const AvailabilityFormCard = <TFieldValues extends FieldValues>({
    title,
    description,
    form,
    formRef,
    handleSubmit,
    children,
}: AvailabilityFormCardProps<TFieldValues>) => (
    <Card>
        <CardHeader>
            <CardTitle as="h3">{title}</CardTitle>
            <p className="text-muted-foreground text-sm">{description}</p>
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
                    {children}
                </form>
            </Form>
        </CardContent>
    </Card>
);
