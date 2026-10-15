import Link from 'next/link';

import { ArrowRight } from 'lucide-react';

import { ExamPreview, PageHero } from '@/components/marketing';
import { Button } from '@/components/ui/button';

import { authRoutes, publicRoutes } from '@/lib/routes';
import { ACCOUNT_PROMISE, GUEST_EXAM_RULES } from '@/lib/theory-exam-facts';

import { examPreview } from '../lib/content';

export const PublicTheoryExamHeroSection = () => (
    <PageHero
        bleedTop
        eyebrow="Darmowy test na prawo jazdy"
        title="Sprawdź, czy zdasz egzamin teoretyczny na prawo jazdy"
        lede={`Rozwiąż próbny test w formacie zgodnym z egzaminem państwowym i od razu poznaj wynik. ${GUEST_EXAM_RULES} ${ACCOUNT_PROMISE}`}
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
