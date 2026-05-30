'use client';

import { useActionState, useEffect } from 'react';
import { useRouter } from 'next/navigation';

import { MessageSquareText, Save, Star } from 'lucide-react';
import { toast } from 'sonner';

import { SingleSelect } from '@/components/select';
import { Badge } from '@/components/ui/badge';
import { Button } from '@/components/ui/button';
import { Spinner } from '@/components/ui/spinner';
import { Textarea } from '@/components/ui/textarea';

import type { FormState } from '@/types/formState';
import { formatDate } from '@/utils/date';

import { COURSE_REVIEW_STATUS_META } from '../lib/constants';
import type { CourseReview, MyCourse } from '../lib/schemas';

const INITIAL_STATE: FormState = { success: false };
const RATING_OPTIONS = [5, 4, 3, 2, 1] as const;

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

const ReviewPreview = ({ review }: { review: CourseReview }) => {
    const statusMeta = COURSE_REVIEW_STATUS_META[review.status];

    return (
        <div className="space-y-3 rounded-lg border p-3">
            <div className="flex flex-wrap items-center justify-between gap-2">
                <div className="flex items-center gap-2">
                    <Star
                        className="size-4 shrink-0 fill-yellow-500 text-yellow-500"
                        aria-hidden="true"
                    />
                    <span className="text-sm font-bold">{review.rating}/5</span>
                    <span className="text-muted-foreground text-xs">
                        {formatDate(review.date, { long: true })}
                    </span>
                </div>
                <Badge variant={statusMeta.badgeVariant} showIcon>
                    {statusMeta.label}
                </Badge>
            </div>

            <p className="text-muted-foreground text-sm leading-relaxed">
                {review.comment || 'Opinia została dodana bez komentarza.'}
            </p>
        </div>
    );
};

export const CourseReviewCard = ({
    course,
    createReviewAction,
}: CourseReviewCardProps) => {
    const router = useRouter();
    const [state, formAction, pending] = useActionState(
        createReviewAction,
        INITIAL_STATE,
    );
    const eligible = canCreateReview(course);

    useEffect(() => {
        if (!state.message) return;

        if (state.success) {
            toast.success(state.message);
            router.refresh();
        } else {
            toast.error(state.message);
        }
    }, [router, state.message, state.success]);

    return (
        <div className="space-y-3 rounded-xl border p-4">
            <div className="flex items-center gap-2">
                <MessageSquareText className="size-4" aria-hidden="true" />
                <h2 className="text-sm font-bold">Opinia o kursie</h2>
            </div>

            {course.review ? (
                <ReviewPreview review={course.review} />
            ) : eligible ? (
                <form
                    action={formAction}
                    className="grid gap-3 rounded-lg border p-3"
                >
                    <p className="text-muted-foreground text-sm">
                        Podziel się opinią po pierwszych jazdach. Opinia
                        zostanie opublikowana od razu i będzie widoczna na
                        profilu szkoły.
                    </p>

                    <div className="grid gap-1">
                        <label
                            htmlFor="course-review-rating"
                            className="text-sm font-bold"
                        >
                            Ocena
                        </label>
                        <SingleSelect
                            id="course-review-rating"
                            name="rating"
                            label="Ocena"
                            showLabel={false}
                            options={RATING_OPTIONS.map((rating) => ({
                                value: String(rating),
                                label: `${rating} ${rating === 1 ? 'gwiazdka' : 'gwiazdek'}`,
                            }))}
                            defaultValue="5"
                            showClearOption={false}
                        />
                    </div>

                    <div className="grid gap-1">
                        <label
                            htmlFor="course-review-comment"
                            className="text-sm font-bold"
                        >
                            Komentarz
                        </label>
                        <Textarea
                            id="course-review-comment"
                            name="comment"
                            maxLength={2000}
                            placeholder="Napisz, co działa dobrze albo co warto poprawić..."
                        />
                    </div>

                    <Button type="submit" size="sm" disabled={pending}>
                        {pending ? (
                            <Spinner />
                        ) : (
                            <Save
                                className="size-4 shrink-0"
                                aria-hidden="true"
                            />
                        )}
                        Dodaj opinię
                    </Button>
                </form>
            ) : (
                <p className="text-muted-foreground rounded-lg border p-3 text-sm">
                    Opinię będzie można dodać po pierwszej zakończonej jeździe
                    albo po zakończeniu kursu.
                </p>
            )}
        </div>
    );
};
