import { redirect } from 'next/navigation';

import { ExamQuestionSection } from '@/components/marketing';
import { PublicSiteShell, publicNavItems } from '@/components/public-site';

import { BRAND_NAME } from '@/lib/brand';
import { dashboardRoutes } from '@/lib/routes';
import { publicPageMetadata } from '@/lib/seo/metadata';
import { getCurrentUserOptional } from '@/server';

import { DemoAccountsSection } from './components/DemoAccountsSection';
import { HeroSection } from './components/HeroSection';
import { LessonRelaySection } from './components/LessonRelaySection';
import { ParkingStrip } from './components/ParkingStrip';

export const metadata = publicPageMetadata({
    title: 'Kurs na prawo jazdy bez przepisywania kart jazdy',
    description: `${BRAND_NAME} prowadzi kurs od teorii po ostatni podpis. Instruktor, kursant i biuro szkoły jazdy widzą ten sam wpis na swoich ekranach.`,
    canonical: '/',
});

const LandingPage = async () => {
    const currentUser = await getCurrentUserOptional();
    if (currentUser) redirect(dashboardRoutes.home.format());

    return (
        <PublicSiteShell
            variant="landing"
            items={publicNavItems}
            navLabel="Nawigacja główna"
        >
            <HeroSection />
            <LessonRelaySection />
            <ExamQuestionSection className="lg:my-24" />
            <DemoAccountsSection />
            <ParkingStrip />
        </PublicSiteShell>
    );
};

export default LandingPage;
