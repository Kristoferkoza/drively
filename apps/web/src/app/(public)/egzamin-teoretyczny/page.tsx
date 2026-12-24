import Link from 'next/link';

import { JsonLd } from '@/components/JsonLd';
import { ExamQuestionSection, PageIntro } from '@/components/marketing';
import { Button } from '@/components/ui/button';

import { BRAND_NAME } from '@/lib/brand';
import { authRoutes, publicRoutes } from '@/lib/routes';
import { publicPageMetadata } from '@/lib/seo/metadata';
import { ACCOUNT_PROMISE, GUEST_EXAM_RULES } from '@/lib/theory-exam-facts';

import { ExamFaqSection } from './components/ExamFaqSection';
import { ExamFormatSection } from './components/ExamFormatSection';
import { breadcrumbJsonLd, faqJsonLd } from './lib/content';

export const metadata = publicPageMetadata({
    title: 'Egzamin teoretyczny na prawo jazdy: test próbny online',
    description: `Sprawdź, jak wygląda egzamin teoretyczny na prawo jazdy. Poznaj zasady testu, typy pytań i przygotuj się do nauki teorii w ${BRAND_NAME}.`,
    canonical: publicRoutes.theoryExam.format(),
});

const PublicTheoryExamPage = () => (
    <div className="space-y-16 lg:space-y-24">
        <JsonLd data={breadcrumbJsonLd} />
        <JsonLd data={faqJsonLd} />

        <PageIntro
            title="Sprawdź, czy zdasz teorię"
            actions={
                <>
                    <Button asChild>
                        <Link href={publicRoutes.theoryExamStart.format()}>
                            Rozpocznij darmowy egzamin
                        </Link>
                    </Button>
                    <Button variant="outline" asChild>
                        <Link href={authRoutes.register.format()}>
                            Załóż konto
                        </Link>
                    </Button>
                </>
            }
        >
            {GUEST_EXAM_RULES} {ACCOUNT_PROMISE}
        </PageIntro>

        <ExamQuestionSection className="relative left-1/2 w-screen -translate-x-1/2" />
        <ExamFormatSection />
        <ExamFaqSection />
    </div>
);

export default PublicTheoryExamPage;
