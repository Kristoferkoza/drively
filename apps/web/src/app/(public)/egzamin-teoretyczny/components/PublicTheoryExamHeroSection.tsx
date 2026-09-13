import Link from 'next/link';

import { ArrowRight } from 'lucide-react';

import { ExamPreview, PageHero } from '@/components/marketing';
import { Button } from '@/components/ui/button';

import { authRoutes, publicRoutes } from '@/lib/routes';

import { examPreview } from '../lib/content';

export const PublicTheoryExamHeroSection = () => (
    <PageHero
        bleedTop
        eyebrow="Darmowy test na prawo jazdy"
        title="Sprawdź, czy zdasz egzamin teoretyczny na prawo jazdy"
        lede="Rozwiąż próbny test w formacie zgodnym z egzaminem państwowym i od razu poznaj wynik. Darmowe podejście działa bez logowania, a konto zapisuje Twoje wyniki i odblokowuje pełną naukę teorii."
        actions={
            <>
                <Button asChild icon={ArrowRight} iconPosition="end">
                    <Link href={publicRoutes.theoryExamStart.format()}>
                        Rozpocznij darmowy egzamin
                    </Link>
                </Button>
                <Button variant="outline" asChild>
                    <Link href={authRoutes.register.format()}>Załóż konto</Link>
                </Button>
            </>
        }
        preview={<ExamPreview {...examPreview} />}
    />
);
