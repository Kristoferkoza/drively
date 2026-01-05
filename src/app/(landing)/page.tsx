import { HeroSection } from './components/HeroSection';
import { LandingNavbar } from './components/LandingNavbar';

export default function LandingPage() {
    return (
        <div>
            <LandingNavbar />
            <main>
                <HeroSection />
                {/* ADDITIONAL LANDING PAGE SECTIONS HERE */}
            </main>
            {/* FOOTER */}
        </div>
    );
}
