import { Star } from 'lucide-react';

import { Card, CardContent, CardHeader, CardTitle } from '@/components/ui/card';

import type { PublicSchoolDetails } from '../../../lib/schemas';

interface PublicSchoolReviewsSectionProps {
    school: PublicSchoolDetails;
}

export const PublicSchoolReviewsSection = ({
    school,
}: PublicSchoolReviewsSectionProps) => {
    if (school.reviews.length === 0) return null;

    return (
        <Card>
            <CardHeader>
                <CardTitle>Opinie kursantów</CardTitle>
            </CardHeader>
            <CardContent className="space-y-4">
                {school.reviews.map((review) => (
                    <div
                        key={review.uuid}
                        className="border-border space-y-1 rounded-lg border p-4"
                    >
                        <div className="flex items-center justify-between gap-2">
                            <span className="font-bold">
                                {review.authorName}
                            </span>
                            <span className="flex items-center gap-1 text-sm">
                                <Star
                                    className="size-3.5 shrink-0 fill-yellow-500 text-yellow-500"
                                    aria-hidden="true"
                                />
                                {review.rating}/5
                            </span>
                        </div>
                        <p className="text-muted-foreground text-sm">
                            kat. {review.category}
                        </p>
                        {review.comment && (
                            <p className="text-sm">{review.comment}</p>
                        )}
                    </div>
                ))}
            </CardContent>
        </Card>
    );
};
