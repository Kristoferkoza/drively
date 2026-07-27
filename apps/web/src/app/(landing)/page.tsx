import { redirect } from 'next/navigation';

import {
    PublicSiteFooter,
    PublicSiteNavbar,
    landingNavItems,
} from '@/components/public-site';

import { publicPageMetadata } from '@/lib/seo/metadata';
import { getCurrentUserOptional } from '@/server';

import { CTASection } from './components/CTASection';
import { FAQSection } from './components/FAQSection';
import { FeaturesSection } from './components/FeaturesSection';
import { HeroSection } from './components/HeroSection';
import { HowItWorksSection } from './components/HowItWorksSection';
import { JourneyStrip } from './components/JourneyStrip';
import { SchoolSection } from './components/SchoolSection';

export const metadata = publicPageMetadata({
    title: 'Prawo jazdy online - teoria, kursy i szkoły jazdy',
    description:
        'Ucz się teorii na prawo jazdy, porównuj szkoły jazdy i prowadź cały kurs w jednym miejscu. Drively pomaga przygotować się do egzaminu krok po kroku.',
    canonical: '/',
});

const LandingPage = async () => {
    const currentUser = await getCurrentUserOptional();

    if (currentUser) {
        redirect('/strona-glowna');
    }

    return (
        <div className="bg-background flex h-screen w-full flex-col">
            <PublicSiteNavbar
                items={landingNavItems}
                variant="landing"
                navLabel="Nawigacja landing page"
                showThemeToggle
            />
            <main
                id="main-content"
                tabIndex={-1}
                className="min-h-0 min-w-0 flex-1 overflow-x-hidden overflow-y-auto"
            >
                <HeroSection />
                <JourneyStrip />
                <HowItWorksSection />
                <FeaturesSection />
                <SchoolSection />
                <FAQSection />
                <CTASection />
                <PublicSiteFooter />
            </main>
        </div>
    );
};

export default LandingPage;
