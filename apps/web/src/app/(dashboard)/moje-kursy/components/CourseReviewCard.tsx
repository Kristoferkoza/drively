import { MessageSquareText } from 'lucide-react';

import { IconText } from '@/components/IconText';
import { ReportContentDialog } from '@/components/moderation/ReportContentDialog';
import { ReviewStars } from '@/components/reviews/ReviewStars';
import { ReviewStatusBadge } from '@/components/status';
import {
    Card,
    CardContent,
    CardDescription,
    CardHeader,
    CardTitle,
} from '@/components/ui/card';

import { BRAND_NAME } from '@/lib/brand';
import { formatDate } from '@/lib/formatters/date';
import { reportSchoolReviewAction } from '@/lib/moderation/actions';
import type { FormState } from '@/types/form-state';

import type { CourseReview, MyCourse } from '../lib/schemas';
import { CourseReviewForm } from './CourseReviewForm';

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
}: CourseReviewCardProps) => (
    <Card>
        <CardHeader>
            <IconText icon={MessageSquareText} iconTone="primary">
                <CardTitle>Opinia o kursie</CardTitle>
            </IconText>
            <CardDescription>
                Twoja opinia pomaga szkole i przyszłym kursantom.
            </CardDescription>
        </CardHeader>

        <CardContent>
            {course.review ? (
                <ReviewPreview review={course.review} />
            ) : canCreateReview(course) ? (
                <CourseReviewForm createReviewAction={createReviewAction} />
            ) : (
                <p className="text-muted-foreground bg-muted/40 rounded-md p-4 text-sm">
                    Opinię będzie można dodać po pierwszej zakończonej jeździe
                    albo po zakończeniu kursu.
                </p>
            )}
        </CardContent>
    </Card>
);
