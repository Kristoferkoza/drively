import { redirect } from 'next/navigation';

import { getMyProfileBasic } from '@/lib/profile/basic/service';

import { CTASection } from './components/CTASection';
import { FAQSection } from './components/FAQSection';
import { FeaturesSection } from './components/FeaturesSection';
import { HeroSection } from './components/HeroSection';
import { HowItWorksSection } from './components/HowItWorksSection';
import { LandingFooter } from './components/LandingFooter';
import { LandingNavbar } from './components/LandingNavbar';
import { StatsSection } from './components/StatsSection';

export default async function LandingPage() {
    const profile = await getMyProfileBasic();

    if (profile?.profileStatus === 'active') {
        if (profile.userType !== 'instructor') {
            redirect('/strona-glowna');
        }

        // Instructor also needs to have school selected
        if (profile.school) {
            redirect('/strona-glowna');
        } else {
            redirect('/wybierz-szkole');
        }
    }

    return (
        <div className="bg-background flex h-screen w-full">
            <LandingNavbar />
            <main className="flex flex-1 flex-col overflow-auto">
                <HeroSection />
                <StatsSection />
                <HowItWorksSection />
                <FeaturesSection />
                <FAQSection />
                <CTASection />
                <LandingFooter />
            </main>
        </div>
    );
}
