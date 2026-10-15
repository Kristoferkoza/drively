'use client';

import { useState } from 'react';
import { useRouter } from 'next/navigation';

import { Save } from 'lucide-react';

import { ConfirmDialog } from '@/components/ConfirmDialog';
import {
    StarRatingFormField,
    TextareaFormField,
} from '@/components/form-fields';
import { ReviewStars } from '@/components/reviews/ReviewStars';
import { Button } from '@/components/ui/button';
import { Form } from '@/components/ui/form';

import { useFormStateToast } from '@/hooks/use-form-state-toast';
import { useHookFormActionState } from '@/hooks/use-hook-form-action-state';
import type { FormState } from '@/types/form-state';

import { createMyCourseReviewSchema } from '../lib/schemas';

// The school profile is off in the pilot, so the copy says who reads a review
// today and who will once the school search is back.
const REVIEW_AUDIENCE_NOTE =
    'Opinię zobaczy szkoła w swoim panelu, a po uruchomieniu wyszukiwarki szkół każdy, kto ją przegląda. Podpiszemy ją Twoim imieniem i pierwszą literą nazwiska.';

export const CourseReviewForm = ({
    createReviewAction,
    submitVariant = 'default',
}: {
    createReviewAction: (
        prev: FormState,
        formData: FormData,
    ) => Promise<FormState>;
    // A card whose own action is primary sends the review as a secondary one.
    submitVariant?: 'default' | 'outline';
}) => {
    const router = useRouter();
    const [confirmOpen, setConfirmOpen] = useState(false);
    const { form, formRef, handleSubmit, state, pending } =
        useHookFormActionState({
            action: createReviewAction,
            schema: createMyCourseReviewSchema,
            defaultFormValues: {
                rating: '',
                comment: '',
            },
        });
    const ratingValue = form.watch('rating');
    const commentValue = form.watch('comment');

    useFormStateToast(state, {
        onSuccess: () => {
            form.reset();
            router.refresh();
        },
    });

    // Validates before opening the confirmation, so an unselected rating surfaces
    // the field's own error instead of confirming a review that cannot be sent.
    const requestSend = async () => {
        const valid = await form.trigger();
        if (valid) setConfirmOpen(true);
    };

    const confirmSend = () => {
        setConfirmOpen(false);
        void handleSubmit();
    };

    return (
        <>
            <Form {...form}>
                <form
                    method="post"
                    ref={formRef}
                    onSubmit={handleSubmit}
                    className="bg-muted/40 grid gap-3 rounded-md p-4"
                    noValidate
                >
                    <StarRatingFormField
                        control={form.control}
                        name="rating"
                        label="Ocena"
                        disabled={pending}
                    />

                    <TextareaFormField
                        control={form.control}
                        name="comment"
                        label="Komentarz (opcjonalnie)"
                        maxLength={2000}
                        placeholder="Napisz, co działa dobrze albo co warto poprawić..."
                    />

                    <p className="text-muted-foreground text-sm">
                        {REVIEW_AUDIENCE_NOTE}
                    </p>

                    <Button
                        type="button"
                        variant={submitVariant}
                        size="sm"
                        icon={Save}
                        loading={pending}
                        onClick={requestSend}
                    >
                        Dodaj opinię
                    </Button>
                </form>
            </Form>

            <ConfirmDialog
                open={confirmOpen}
                onOpenChange={setConfirmOpen}
                title="Wysłać opinię?"
                description={
                    <div className="space-y-3">
                        <p>
                            {REVIEW_AUDIENCE_NOTE} Po wysłaniu nie da się jej
                            już zmienić ani wycofać.
                        </p>
                        <div className="bg-muted/40 space-y-2 rounded-md p-4">
                            <div className="flex items-center gap-2">
                                <ReviewStars
                                    rating={Number(ratingValue) || 0}
                                />
                                <span className="text-foreground text-sm font-bold">
                                    {ratingValue || '-'}/5
                                </span>
                            </div>
                            <p className="text-muted-foreground text-sm leading-relaxed">
                                {commentValue?.trim() ||
                                    'Opinia zostanie dodana bez komentarza.'}
                            </p>
                        </div>
                    </div>
                }
                confirmLabel="Wyślij opinię"
                onConfirm={confirmSend}
            />
        </>
    );
};
