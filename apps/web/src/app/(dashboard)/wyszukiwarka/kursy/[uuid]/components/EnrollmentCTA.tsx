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
                <Button className="w-full" disabled>
                    <CreditCard
                        className="size-4 shrink-0"
                        aria-hidden="true"
                    />
                    Przejdź do płatności
                </Button>
            ) : (
                <Button className="w-full" asChild>
                    <Link href={href}>
                        <CreditCard
                            className="size-4 shrink-0"
                            aria-hidden="true"
                        />
                        Przejdź do płatności
                    </Link>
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
