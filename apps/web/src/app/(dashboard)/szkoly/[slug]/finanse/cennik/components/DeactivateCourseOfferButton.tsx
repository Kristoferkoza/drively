'use client';

import { useTransition } from 'react';
import { useRouter } from 'next/navigation';

import { toast } from 'sonner';

import { Button } from '@/components/ui/button';
import { Spinner } from '@/components/ui/spinner';

import { deactivateCourseOffer } from '../lib/actions';

interface DeactivateCourseOfferButtonProps {
    schoolSlug: string;
    offerUuid: string;
    disabled?: boolean;
}

export const DeactivateCourseOfferButton = ({
    schoolSlug,
    offerUuid,
    disabled = false,
}: DeactivateCourseOfferButtonProps) => {
    const router = useRouter();
    const [pending, startTransition] = useTransition();

    return (
        <Button
            type="button"
            variant="destructive"
            size="sm"
            disabled={disabled || pending}
            onClick={() => {
                startTransition(async () => {
                    const result = await deactivateCourseOffer(
                        schoolSlug,
                        offerUuid,
                    );
                    if (result.success) {
                        toast.success(
                            result.message ?? 'Oferta została dezaktywowana.',
                        );
                        router.refresh();
                    } else {
                        toast.error(
                            result.message ??
                                'Nie udało się dezaktywować oferty.',
                        );
                    }
                });
            }}
        >
            Dezaktywuj
            {pending && <Spinner />}
        </Button>
    );
};
