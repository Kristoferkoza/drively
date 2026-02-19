import Link from 'next/link';

import { CreditCard } from 'lucide-react';

import { StickyCTAWrapper } from '@/components/StickyCTAWrapper';
import { Button } from '@/components/ui/button';

export const EnrollmentCTA = ({ href }: { href: string }) => (
    <StickyCTAWrapper>
        <Button className="w-full" asChild>
            <Link href={href}>
                <CreditCard className="size-4 shrink-0" aria-hidden="true" />
                Przejdź do płatności
            </Link>
        </Button>
    </StickyCTAWrapper>
);
