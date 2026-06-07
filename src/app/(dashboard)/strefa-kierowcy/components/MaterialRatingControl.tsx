'use client';

import { useFormStatus } from 'react-dom';

import { Star, X } from 'lucide-react';

import { Button } from '@/components/ui/button';

import { rateMaterial, removeMaterialRating } from '../lib/actions';

const RATING_VALUES = [1, 2, 3, 4, 5] as const;

interface MaterialRatingControlProps {
    postUuid: string;
    myRating: number | null;
}

interface MaterialRatingButtonsProps {
    myRating: number | null;
}

const MaterialRatingButtons = ({ myRating }: MaterialRatingButtonsProps) => {
    const { pending } = useFormStatus();

    return (
        <div className="flex flex-wrap items-center gap-2">
            {RATING_VALUES.map((value) => (
                <Button
                    key={value}
                    type="submit"
                    name="value"
                    value={value}
                    variant={myRating === value ? 'success' : 'outline'}
                    size="sm"
                    disabled={pending}
                    aria-label={`Oceń materiał na ${value} z 5`}
                    aria-pressed={myRating === value}
                >
                    <Star className="size-4 shrink-0" aria-hidden="true" />
                    {value}
                </Button>
            ))}
        </div>
    );
};

const RemoveMaterialRatingButton = () => {
    const { pending } = useFormStatus();

    return (
        <Button type="submit" variant="ghost" size="sm" disabled={pending}>
            <X className="size-4 shrink-0" aria-hidden="true" />
            Usuń ocenę
        </Button>
    );
};

export const MaterialRatingControl = ({
    postUuid,
    myRating,
}: MaterialRatingControlProps) => {
    const rateAction = rateMaterial.bind(null, postUuid);
    const removeAction = removeMaterialRating.bind(null, postUuid);

    return (
        <div className="space-y-3 rounded-lg border p-4">
            <div className="space-y-1">
                <p className="text-sm font-bold">Twoja ocena materiału</p>
                <p className="text-muted-foreground text-sm">
                    Oceń materiał w skali od 1 do 5. Możesz zmienić ocenę
                    w każdej chwili.
                </p>
            </div>

            <form action={rateAction}>
                <MaterialRatingButtons myRating={myRating} />
            </form>

            {myRating !== null && (
                <form action={removeAction}>
                    <RemoveMaterialRatingButton />
                </form>
            )}
        </div>
    );
};
