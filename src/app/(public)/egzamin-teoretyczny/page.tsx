import { JsonLd } from '@/components/JsonLd';

import { publicRoutes } from '@/lib/routes';
import { publicPageMetadata } from '@/lib/seo/metadata';

import { HowTheoryExamWorksSection } from './components/HowTheoryExamWorksSection';
import { PublicTheoryExamHeroSection } from './components/PublicTheoryExamHeroSection';
import { TheoryExamBenefitsSection } from './components/TheoryExamBenefitsSection';
import { TheoryExamFaqSection } from './components/TheoryExamFaqSection';
import { TheoryExamFeatureSection } from './components/TheoryExamFeatureSection';
import { TheoryExamFinalCtaSection } from './components/TheoryExamFinalCtaSection';
import { TheoryExamTopicsSection } from './components/TheoryExamTopicsSection';
import { breadcrumbJsonLd, faqJsonLd } from './lib/content';

export const metadata = publicPageMetadata({
    title: 'Egzamin teoretyczny na prawo jazdy - test próbny online',
    description:
        'Sprawdź, jak wygląda egzamin teoretyczny na prawo jazdy. Poznaj zasady testu, typy pytań i przygotuj się do nauki teorii w Drivingo.',
    canonical: publicRoutes.theoryExam.format(),
});

const PublicTheoryExamPage = () => {
    return (
        <>
            <JsonLd data={breadcrumbJsonLd} />
            <JsonLd data={faqJsonLd} />

            <div className="space-y-16 pb-10 sm:space-y-20">
                <PublicTheoryExamHeroSection />
                <HowTheoryExamWorksSection />
                <TheoryExamFeatureSection />
                <TheoryExamBenefitsSection />
                <TheoryExamTopicsSection />
                <TheoryExamFaqSection />
                <TheoryExamFinalCtaSection />
            </div>
        </>
    );
};

export default PublicTheoryExamPage;
