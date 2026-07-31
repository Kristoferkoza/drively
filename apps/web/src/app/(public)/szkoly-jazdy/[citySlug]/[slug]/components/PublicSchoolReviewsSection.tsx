import { ReviewCard } from '@/components/reviews/ReviewCard';
import { Card, CardContent, CardHeader, CardTitle } from '@/components/ui/card';

import type { PublicSchoolDetails } from '../../../lib/schemas';

interface PublicSchoolReviewsSectionProps {
    school: PublicSchoolDetails;
}

/**
 * Reviews on the public profile (L26-MKT-03).
 *
 * The rows are the shared `ReviewCard`, not a second hand-rolled version of it.
 * The copy that used to live here had already drifted: no avatar, no date, and
 * a category written as "kat. B" where the rest of the product writes
 * "Kat. B - Samochód osobowy".
 */
export const PublicSchoolReviewsSection = ({
    school,
}: PublicSchoolReviewsSectionProps) => {
    if (school.reviews.length === 0) return null;

    return (
        <Card>
            <CardHeader>
                <CardTitle>Opinie kursantów</CardTitle>
            </CardHeader>
            <CardContent className="space-y-3">
                {school.reviews.map((review) => (
                    <ReviewCard key={review.uuid} review={review} />
                ))}
            </CardContent>
        </Card>
    );
};
