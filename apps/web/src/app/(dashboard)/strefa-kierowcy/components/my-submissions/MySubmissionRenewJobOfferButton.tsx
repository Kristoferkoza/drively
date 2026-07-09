'use client';

import { RefreshCw } from 'lucide-react';
import { useFormStatus } from 'react-dom';

import { Button } from '@/components/ui/button';

import { renewJobOffer } from '../../lib/actions';

interface MySubmissionRenewJobOfferButtonProps {
    postUuid: string;
}

const MySubmissionRenewJobOfferSubmitButton = () => {
    const { pending } = useFormStatus();

    return (
        <Button type="submit" size="sm" variant="outline" disabled={pending}>
            <RefreshCw className="size-4 shrink-0" aria-hidden="true" />
            {pending ? 'Odnawianie...' : 'Odnów ofertę'}
        </Button>
    );
};

export const MySubmissionRenewJobOfferButton = ({
    postUuid,
}: MySubmissionRenewJobOfferButtonProps) => (
    <form action={renewJobOffer.bind(null, postUuid)}>
        <MySubmissionRenewJobOfferSubmitButton />
    </form>
);
