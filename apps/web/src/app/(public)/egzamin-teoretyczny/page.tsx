import { JsonLd } from '@/components/JsonLd';

import { BRAND_NAME } from '@/lib/brand';
import { publicRoutes } from '@/lib/routes';
import { publicPageMetadata } from '@/lib/seo/metadata';

import { HowTheoryExamWorksSection } from './components/HowTheoryExamWorksSection';
import { PublicTheoryExamHeroSection } from './components/PublicTheoryExamHeroSection';
import { TheoryExamFaqSection } from './components/TheoryExamFaqSection';
import { TheoryExamFinalCtaSection } from './components/TheoryExamFinalCtaSection';
import { TheoryExamTopicsSection } from './components/TheoryExamTopicsSection';
import { breadcrumbJsonLd, faqJsonLd } from './lib/content';

export const metadata = publicPageMetadata({
    title: 'Egzamin teoretyczny na prawo jazdy - test próbny online',
    description: `Sprawdź, jak wygląda egzamin teoretyczny na prawo jazdy. Poznaj zasady testu, typy pytań i przygotuj się do nauki teorii w ${BRAND_NAME}.`,
    canonical: publicRoutes.theoryExam.format(),
});

const PublicTheoryExamPage = () => {
    return (
        <>
            <JsonLd data={breadcrumbJsonLd} />
            <JsonLd data={faqJsonLd} />

            <PublicTheoryExamHeroSection />
            <HowTheoryExamWorksSection />
            <TheoryExamTopicsSection />
            <TheoryExamFaqSection />
            <TheoryExamFinalCtaSection />
        </>
    );
};

export default PublicTheoryExamPage;
