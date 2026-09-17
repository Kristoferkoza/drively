'use client';

import { useState } from 'react';
import { useRouter } from 'next/navigation';

import { Save } from 'lucide-react';

import {
    StarRatingFormField,
    TextareaFormField,
} from '@/components/form-fields';
import { ReviewStars } from '@/components/reviews/ReviewStars';
import {
    AlertDialog,
    AlertDialogAction,
    AlertDialogCancel,
    AlertDialogContent,
    AlertDialogDescription,
    AlertDialogFooter,
    AlertDialogHeader,
    AlertDialogTitle,
} from '@/components/ui/alert-dialog';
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
}: {
    createReviewAction: (
        prev: FormState,
        formData: FormData,
    ) => Promise<FormState>;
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
                        size="sm"
                        icon={Save}
                        loading={pending}
                        onClick={requestSend}
                    >
                        Dodaj opinię
                    </Button>
                </form>
            </Form>

            <AlertDialog open={confirmOpen} onOpenChange={setConfirmOpen}>
                <AlertDialogContent>
                    <AlertDialogHeader>
                        <AlertDialogTitle>Wysłać opinię?</AlertDialogTitle>
                        <AlertDialogDescription>
                            {REVIEW_AUDIENCE_NOTE} Z tego ekranu nie da się jej
                            ani poprawić, ani wycofać.
                        </AlertDialogDescription>
                    </AlertDialogHeader>

                    <div className="bg-muted/40 space-y-2 rounded-md p-4">
                        <div className="flex items-center gap-2">
                            <ReviewStars rating={Number(ratingValue) || 0} />
                            <span className="text-sm font-bold">
                                {ratingValue || '-'}/5
                            </span>
                        </div>
                        <p className="text-muted-foreground text-sm leading-relaxed">
                            {commentValue?.trim() ||
                                'Opinia zostanie dodana bez komentarza.'}
                        </p>
                    </div>

                    <AlertDialogFooter>
                        <AlertDialogCancel>Anuluj</AlertDialogCancel>
                        <AlertDialogAction onClick={confirmSend}>
                            Wyślij opinię
                        </AlertDialogAction>
                    </AlertDialogFooter>
                </AlertDialogContent>
            </AlertDialog>
        </>
    );
};
