'use client';

import { X } from 'lucide-react';
import { useFormStatus } from 'react-dom';

import { StarRatingInput } from '@/components/reviews/StarRatingInput';
import { Button } from '@/components/ui/button';

import { rateMaterial, removeMaterialRating } from '../lib/actions';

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
        <StarRatingInput
            name="value"
            value={myRating}
            submitOnSelect
            disabled={pending}
            aria-label="Oceń materiał"
            getRatingLabel={(rating, selected) =>
                selected
                    ? `Aktualna ocena materiału: ${rating} z 5`
                    : `Oceń materiał na ${rating} z 5`
            }
        />
    );
};

const RemoveMaterialRatingButton = () => {
    const { pending } = useFormStatus();

    return (
        <Button
            type="submit"
            variant="ghost"
            size="sm"
            icon={X}
            disabled={pending}
        >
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
                    Kliknij gwiazdkę, żeby wybrać ocenę od 1 do 5. Możesz
                    zmienić ocenę w każdej chwili.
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
