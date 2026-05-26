'use client';

import { useTransition } from 'react';
import { useRouter } from 'next/navigation';

import { toast } from 'sonner';

import { Button } from '@/components/ui/button';
import { Spinner } from '@/components/ui/spinner';

import { updateSchoolReviewVisibility } from '../lib/actions';

interface ReviewVisibilityButtonProps {
    schoolUuid: string;
    reviewUuid: string;
    isPublic: boolean;
}

export const ReviewVisibilityButton = ({
    schoolUuid,
    reviewUuid,
    isPublic,
}: ReviewVisibilityButtonProps) => {
    const router = useRouter();
    const [pending, startTransition] = useTransition();
    const nextIsPublic = !isPublic;

    return (
        <Button
            type="button"
            variant={isPublic ? 'destructive-outline' : 'outline'}
            size="xs"
            disabled={pending}
            onClick={() => {
                startTransition(async () => {
                    const result = await updateSchoolReviewVisibility(
                        schoolUuid,
                        reviewUuid,
                        nextIsPublic,
                    );

                    if (result.success) {
                        toast.success(result.message ?? 'Widoczność opinii zmieniona.');
                        router.refresh();
                    } else {
                        toast.error(
                            result.message ?? 'Nie udało się zmienić opinii.',
                        );
                    }
                });
            }}
        >
            {nextIsPublic ? 'Opublikuj' : 'Ukryj'}
            {pending && <Spinner className="size-4" />}
        </Button>
    );
};
