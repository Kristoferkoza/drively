import { redirect } from 'next/navigation';

import {
    landingNavItems,
    PublicSiteFooter,
    PublicSiteNavbar,
} from '@/components/public-site';

import { publicPageMetadata } from '@/lib/seo/metadata';
import { getCurrentUser } from '@/server';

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
        'Ucz się teorii na prawo jazdy, porównuj szkoły jazdy i prowadź cały kurs w jednym miejscu. Drivingo pomaga przygotować się do egzaminu krok po kroku.',
    canonical: '/',
});

export default async function LandingPage() {
    const currentUser = await getCurrentUser();

    if (currentUser) {
        redirect('/strona-glowna');
    }

    return (
        <div className="bg-background flex h-screen w-full">
            <PublicSiteNavbar
                items={landingNavItems}
                variant="landing"
                navLabel="Nawigacja landing page"
                showThemeToggle
            />
            <main className="min-w-0 flex-1 overflow-auto">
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
}
