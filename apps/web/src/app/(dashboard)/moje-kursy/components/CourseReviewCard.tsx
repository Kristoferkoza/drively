'use client';

import { useState } from 'react';
import { useRouter } from 'next/navigation';

import { MessageSquareText, Save } from 'lucide-react';

import { IconText } from '@/components/IconText';
import {
    StarRatingFormField,
    TextareaFormField,
} from '@/components/form-fields';
import { ReportContentDialog } from '@/components/moderation/ReportContentDialog';
import { ReviewStars } from '@/components/reviews/ReviewStars';
import { ReviewStatusBadge } from '@/components/status';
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
import {
    Card,
    CardContent,
    CardDescription,
    CardHeader,
    CardTitle,
} from '@/components/ui/card';
import { Form } from '@/components/ui/form';

import { useFormStateToast } from '@/hooks/useFormStateToast';
import { useHookFormActionState } from '@/hooks/useHookFormActionState';
import { BRAND_NAME } from '@/lib/brand';
import { formatDate } from '@/lib/formatters/date';
import { reportSchoolReviewAction } from '@/lib/moderation/actions';
import type { FormState } from '@/types/formState';

import {
    createMyCourseReviewSchema,
    type CourseReview,
    type MyCourse,
} from '../lib/schemas';

interface CourseReviewCardProps {
    course: MyCourse;
    createReviewAction: (
        prev: FormState,
        formData: FormData,
    ) => Promise<FormState>;
}

const canCreateReview = (course: MyCourse): boolean => {
    if (course.review) return false;
    return course.status === 'INACTIVE' || course.progress.practice.done > 0;
};

const ReviewPreview = ({ review }: { review: CourseReview }) => (
    <div className="bg-muted/40 space-y-3 rounded-md p-4">
        <div className="flex flex-wrap items-center justify-between gap-2">
            <div className="flex items-center gap-2">
                <ReviewStars rating={review.rating} />
                <span className="text-sm font-bold">{review.rating}/5</span>
                <span className="text-muted-foreground text-xs">
                    {formatDate(review.date, { long: true })}
                </span>
            </div>
            <div className="flex items-center gap-2">
                <ReviewStatusBadge status={review.status} context="course" />
                {review.status === 'PUBLIC' && (
                    <ReportContentDialog
                        action={reportSchoolReviewAction.bind(
                            null,
                            review.uuid,
                        )}
                        title="Zgłoś opinię"
                        description={`Zgłoszenie trafi do zespołu ${BRAND_NAME}, który je rozpatrzy.`}
                    />
                )}
            </div>
        </div>

        <p className="text-muted-foreground text-sm leading-relaxed">
            {review.comment || 'Opinia została dodana bez komentarza.'}
        </p>
    </div>
);

export const CourseReviewCard = ({
    course,
    createReviewAction,
}: CourseReviewCardProps) => {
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
    const eligible = canCreateReview(course);
    const ratingValue = form.watch('rating');
    const commentValue = form.watch('comment');

    useFormStateToast(state, {
        onSuccess: () => {
            form.reset();
            router.refresh();
        },
    });

    // The publish button never submits directly (K6: an irreversible action
    // confirms and names its effect). It validates first, so an unselected
    // rating still surfaces the field's own error instead of opening a
    // confirmation for a review that can't be sent.
    const requestPublish = async () => {
        const valid = await form.trigger();
        if (valid) setConfirmOpen(true);
    };

    const confirmPublish = () => {
        setConfirmOpen(false);
        void handleSubmit();
    };

    return (
        <Card>
            <CardHeader>
                <IconText icon={MessageSquareText} iconTone="primary">
                    <CardTitle>Opinia o kursie</CardTitle>
                </IconText>
                <CardDescription>
                    Twoja opinia pomaga innym kursantom wybrać szkołę.
                </CardDescription>
            </CardHeader>

            <CardContent>
                {course.review ? (
                    <ReviewPreview review={course.review} />
                ) : eligible ? (
                    <Form {...form}>
                        <form
                            method="post"
                            ref={formRef}
                            onSubmit={handleSubmit}
                            className="bg-muted/40 grid gap-3 rounded-md p-4"
                            noValidate
                        >
                            <p className="text-muted-foreground text-sm">
                                Podziel się opinią po pierwszych jazdach. Opinia
                                zostanie opublikowana od razu i będzie widoczna
                                na profilu szkoły.
                            </p>

                            <StarRatingFormField
                                control={form.control}
                                name="rating"
                                label="Ocena"
                                disabled={pending}
                            />

                            <TextareaFormField
                                control={form.control}
                                name="comment"
                                label="Komentarz"
                                maxLength={2000}
                                placeholder="Napisz, co działa dobrze albo co warto poprawić..."
                            />

                            <Button
                                type="button"
                                size="sm"
                                icon={Save}
                                loading={pending}
                                onClick={requestPublish}
                            >
                                Dodaj opinię
                            </Button>
                        </form>
                    </Form>
                ) : (
                    <p className="text-muted-foreground bg-muted/40 rounded-md p-4 text-sm">
                        Opinię będzie można dodać po pierwszej zakończonej
                        jeździe albo po zakończeniu kursu.
                    </p>
                )}
            </CardContent>

            <AlertDialog open={confirmOpen} onOpenChange={setConfirmOpen}>
                <AlertDialogContent>
                    <AlertDialogHeader>
                        <AlertDialogTitle>Opublikować opinię?</AlertDialogTitle>
                        <AlertDialogDescription>
                            Opinia trafi od razu na publiczny profil szkoły. Z
                            tego ekranu nie da się jej ani poprawić, ani
                            wycofać.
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
                        <AlertDialogAction onClick={confirmPublish}>
                            Opublikuj opinię
                        </AlertDialogAction>
                    </AlertDialogFooter>
                </AlertDialogContent>
            </AlertDialog>
        </Card>
    );
};
