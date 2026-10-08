import Link from 'next/link';

import { ArrowRight } from 'lucide-react';

import { CtaBand } from '@/components/marketing';
import { Button } from '@/components/ui/button';

import { authRoutes } from '@/lib/routes';
import { ACCOUNT_PROMISE } from '@/lib/theory-exam-facts';

export const CTASection = () => (
    <CtaBand
        title="Zacznij swoją drogę do prawa jazdy"
        description={`Darmowy test próbny bez logowania. ${ACCOUNT_PROMISE}`}
        footnote="Bez karty kredytowej. Bez zobowiązań."
        actions={
            <Button
                asChild
                icon={ArrowRight}
                iconPosition="end"
                className="bg-white text-blue-600 hover:bg-white/90 hover:text-blue-600"
            >
                <Link href={authRoutes.register.format()}>
                    Załóż darmowe konto
                </Link>
            </Button>
        }
    />
);
