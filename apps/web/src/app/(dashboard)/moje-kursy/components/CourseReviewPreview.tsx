import { ReportContentDialog } from '@/components/moderation/ReportContentDialog';
import { ReviewStars } from '@/components/reviews/ReviewStars';
import { ReviewStatusBadge } from '@/components/status';

import { BRAND_NAME } from '@/lib/brand';
import { formatDate } from '@/lib/formatters/date';
import { reportSchoolReviewAction } from '@/lib/moderation/actions';

import type { CourseReview } from '../lib/schemas';

export const CourseReviewPreview = ({ review }: { review: CourseReview }) => (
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
