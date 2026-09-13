import Link from 'next/link';

import { CtaBand } from '@/components/marketing';
import { Button } from '@/components/ui/button';

import { authRoutes, publicRoutes } from '@/lib/routes';

export const TheoryExamFinalCtaSection = () => (
    <CtaBand
        bleedBottom
        titleId="final-cta-heading"
        title="Rozwiąż test teraz, resztę odblokujesz kontem"
        description="Darmowe podejście jest bez logowania. Po wyniku załóż konto, żeby zapisać postęp i przejść do pełnej nauki teorii."
        actions={
            <>
                <Button
                    asChild
                    className="bg-white text-blue-600 hover:bg-white/90 hover:text-blue-600"
                >
                    <Link href={publicRoutes.theoryExamStart.format()}>
                        Rozpocznij darmowy egzamin
                    </Link>
                </Button>
                <Button
                    asChild
                    variant="outline"
                    className="border-white/40 bg-transparent text-white hover:border-white/60 hover:bg-white/10 hover:text-white"
                >
                    <Link href={authRoutes.register.format()}>Załóż konto</Link>
                </Button>
            </>
        }
    />
);
