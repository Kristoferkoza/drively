import { redirect } from 'next/navigation';

import { PublicSiteShell, publicNavItems } from '@/components/public-site';

import { BRAND_NAME } from '@/lib/brand';
import { isModuleEnabled } from '@/lib/feature-flags';
import { dashboardRoutes } from '@/lib/routes';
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
    description: `Ucz się teorii na prawo jazdy${isModuleEnabled('marketplace') ? ', porównuj szkoły jazdy' : ''} i prowadź cały kurs w jednym miejscu. ${BRAND_NAME} pomaga przygotować się do egzaminu krok po kroku.`,
    canonical: '/',
});

const LandingPage = async () => {
    const currentUser = await getCurrentUserOptional();
    if (currentUser) redirect(dashboardRoutes.home.format());

    return (
        <PublicSiteShell
            variant="landing"
            items={publicNavItems}
            navLabel="Nawigacja landing page"
            showThemeToggle
        >
            <HeroSection />
            <JourneyStrip />
            <HowItWorksSection />
            <FeaturesSection />
            <SchoolSection />
            <FAQSection />
            <CTASection />
        </PublicSiteShell>
    );
};

export default LandingPage;
