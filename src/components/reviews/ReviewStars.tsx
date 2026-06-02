import { Star } from 'lucide-react';

import { cn } from '@/lib/cn';

const STARS = [0, 1, 2, 3, 4] as const;

interface ReviewStarsProps {
    rating: number;
}

export const ReviewStars = ({ rating }: ReviewStarsProps) => (
    <div className="flex" aria-label={`Ocena: ${rating} na 5`} role="img">
        {STARS.map((item) => (
            <Star
                key={item}
                aria-hidden="true"
                className={cn(
                    'size-4 shrink-0',
                    item < rating
                        ? 'fill-yellow-500 text-yellow-500'
                        : 'text-muted',
                )}
            />
        ))}
    </div>
);
