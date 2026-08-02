'use client';

import { useEffect } from 'react';

import { PencilLine } from 'lucide-react';

import { InputFormField, TextareaFormField } from '@/components/form-fields';
import { Button } from '@/components/ui/button';
import { Form } from '@/components/ui/form';
import { Spinner } from '@/components/ui/spinner';

import { useFormStateToast } from '@/hooks/useFormStateToast';
import { useHookFormActionState } from '@/hooks/useHookFormActionState';
import { applyFieldErrors } from '@/lib/forms/applyFieldErrors';

import { reviseDriverZoneDraft } from '../../lib/actions';
import {
    draftRevisionFormSchema,
    type DraftRevisionFormState,
    type DriverZoneModerationSubmission,
} from '../../lib/schemas';

interface SubmissionDraftRevisionFormProps {
    post: DriverZoneModerationSubmission;
}

/**
 * Correcting an automated draft without leaving the queue (L26-DZ-07).
 *
 * Only rendered for entries the source watcher filed. For a person's submission
 * the right action is "request changes", because there is somebody to make
 * them; this author has no account and reads nothing, so a moderator either
 * fixes the sentence here or has to reject an otherwise good entry.
 *
 * The fields start filled with what is in the queue, so a correction is an edit
 * of the text on screen rather than a rewrite from memory.
 */
export const SubmissionDraftRevisionForm = ({
    post,
}: SubmissionDraftRevisionFormProps) => {
    const { form, formRef, handleSubmit, state, pending } =
        useHookFormActionState({
            action: async (
                previousState: DraftRevisionFormState,
                formData: FormData,
            ) => reviseDriverZoneDraft(post.uuid, previousState, formData),
            schema: draftRevisionFormSchema,
            defaultFormValues: {
                title: post.title,
                excerpt: post.excerpt,
                content: post.content,
                summaryForLearners: post.summaryForLearners,
                note: '',
            },
        });

    useFormStateToast(state);

    useEffect(() => {
        applyFieldErrors(form, state.fieldErrors, {
            title: 'title',
            excerpt: 'excerpt',
            content: 'content',
            summaryForLearners: 'summaryForLearners',
            note: 'note',
        });
    }, [form, state]);

    return (
        <Form {...form}>
            <form
                ref={formRef}
                onSubmit={handleSubmit}
                className="space-y-3 rounded-lg border p-4"
                noValidate
            >
                <div className="space-y-1">
                    <p className="text-sm font-bold">Popraw szkic</p>
                    <p className="text-muted-foreground text-sm">
                        Ten wpis przygotował monitoring źródeł prawnych, więc
                        nie ma komu odesłać go do poprawki. Zmień, co trzeba, a
                        potem opublikuj albo odrzuć.
                    </p>
                </div>

                <InputFormField
                    control={form.control}
                    name="title"
                    label="Tytuł"
                    maxLength={180}
                />

                <TextareaFormField
                    control={form.control}
                    name="excerpt"
                    label="Zapowiedź"
                    maxLength={280}
                    rows={2}
                />

                <TextareaFormField
                    control={form.control}
                    name="content"
                    label="Treść"
                    rows={8}
                />

                <TextareaFormField
                    control={form.control}
                    name="summaryForLearners"
                    label="Podsumowanie dla kursantów"
                    maxLength={500}
                    rows={3}
                />

                <TextareaFormField
                    control={form.control}
                    name="note"
                    label="Notatka do historii"
                    maxLength={500}
                    rows={2}
                    placeholder="Trafi do historii statusów razem z listą zmienionych pól."
                />

                <Button type="submit" size="sm" disabled={pending}>
                    {pending ? (
                        <Spinner />
                    ) : (
                        <PencilLine
                            className="size-4 shrink-0"
                            aria-hidden="true"
                        />
                    )}
                    Zapisz poprawkę
                </Button>
            </form>
        </Form>
    );
};
