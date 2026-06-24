import { redirect } from 'next/navigation';

import { getCurrentUser } from '@/server';

import { CTASection } from './components/CTASection';
import { FAQSection } from './components/FAQSection';
import { FeaturesSection } from './components/FeaturesSection';
import { HeroSection } from './components/HeroSection';
import { HowItWorksSection } from './components/HowItWorksSection';
import { LandingFooter } from './components/LandingFooter';
import { LandingNavbar } from './components/LandingNavbar';
import { SchoolSection } from './components/SchoolSection';
import { StatsSection } from './components/StatsSection';

export default async function LandingPage() {
    const currentUser = await getCurrentUser();

    if (currentUser) {
        redirect('/strona-glowna');
    }

    return (
        <div className="bg-background flex h-screen w-full">
            <LandingNavbar />
            <main className="flex flex-1 flex-col overflow-auto">
                <HeroSection />
                <StatsSection />
                <HowItWorksSection />
                <FeaturesSection />
                <SchoolSection />
                <FAQSection />
                <CTASection />
                <LandingFooter />
            </main>
        </div>
    );
}
