import { redirect } from 'next/navigation';

import { getCurrentUser } from '@/server';

import { CTASection } from './components/CTASection';
import { FAQSection } from './components/FAQSection';
import { FeaturesSection } from './components/FeaturesSection';
import { HeroSection } from './components/HeroSection';
import { HowItWorksSection } from './components/HowItWorksSection';
import { JourneyStrip } from './components/JourneyStrip';
import { LandingFooter } from './components/LandingFooter';
import { LandingNavbar } from './components/LandingNavbar';
import { SchoolSection } from './components/SchoolSection';

export default async function LandingPage() {
    const currentUser = await getCurrentUser();

    if (currentUser) {
        redirect('/strona-glowna');
    }

    return (
        <div className="bg-background flex h-screen w-full">
            <LandingNavbar />
            <main className="min-w-0 flex-1 overflow-auto">
                <HeroSection />
                <JourneyStrip />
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
