'use client';

import type { ReactNode, RefObject, SubmitEventHandler } from 'react';

import { Save } from 'lucide-react';
import type { FieldValues, UseFormReturn } from 'react-hook-form';

import { StickyCTAWrapper } from '@/components/StickyCTAWrapper';
import { Button } from '@/components/ui/button';
import { Card, CardContent } from '@/components/ui/card';
import { Form } from '@/components/ui/form';

import { useUnsavedChangesGuard } from '@/hooks/use-unsaved-changes-guard';

import { ReadOnlyNotice } from '../../../shared/components/ReadOnlyNotice';
import { getSettingsReadOnlyNotice } from '../../../shared/lib/empty-states';

/** Every section posts to the same action, so each form carries the school and the section in its values. */
interface SchoolSettingsFormValues {
    schoolSlug: string;
    section: string;
}

/** No heading of its own: the settings page above already names the section. A form
 *  only resets itself after a save; the card asks before unsaved edits are left. */
interface SchoolSettingsFormCardProps<
    TFieldValues extends FieldValues & SchoolSettingsFormValues,
> {
    canEdit: boolean;
    pending: boolean;
    submitLabel: string;
    form: UseFormReturn<TFieldValues>;
    formRef: RefObject<HTMLFormElement | null>;
    handleSubmit: SubmitEventHandler<HTMLFormElement>;
    // Rendered from the page, not kept in form state: any settings write refreshes it.
    updatedAt: Date;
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
    updatedAt,
    children,
}: SchoolSettingsFormCardProps<TFieldValues>) => {
    const { discardDialog } = useUnsavedChangesGuard(form.formState.isDirty);

    return (
        <Card>
            {discardDialog}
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
                            name="expectedUpdatedAt"
                            value={updatedAt.toISOString()}
                        />
                        <ReadOnlyNotice
                            notice={getSettingsReadOnlyNotice(canEdit)}
                        />

                        {children}

                        <StickyCTAWrapper className="bg-card/80 -mx-6 flex px-6 sm:justify-end">
                            <Button
                                type="submit"
                                className="w-full sm:w-auto"
                                icon={Save}
                                loading={pending}
                                disabled={!canEdit}
                            >
                                {submitLabel}
                            </Button>
                        </StickyCTAWrapper>
                    </form>
                </Form>
            </CardContent>
        </Card>
    );
};
