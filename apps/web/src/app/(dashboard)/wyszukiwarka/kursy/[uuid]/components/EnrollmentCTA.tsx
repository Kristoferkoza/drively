import Link from 'next/link';

import { CreditCard } from 'lucide-react';

import { StickyCTAWrapper } from '@/components/StickyCTAWrapper';
import { Button } from '@/components/ui/button';

interface EnrollmentCTAProps {
    href: string;
    disabled?: boolean;
    disabledReason?: string | null;
}

export const EnrollmentCTA = ({
    href,
    disabled = false,
    disabledReason = null,
}: EnrollmentCTAProps) => (
    <StickyCTAWrapper>
        <div className="space-y-2">
            {disabled ? (
                <Button icon={CreditCard} className="w-full" disabled>
                    Przejdź do płatności
                </Button>
            ) : (
                <Button className="w-full" asChild icon={CreditCard}>
                    <Link href={href}>Przejdź do płatności</Link>
                </Button>
            )}

            {disabledReason && (
                <p className="text-danger-text text-center text-sm font-bold">
                    {disabledReason}
                </p>
            )}
        </div>
    </StickyCTAWrapper>
);
