import { getCurrentUser } from '@/server';

import { getMyCourses } from '../moje-kursy/lib/api';
import {
    getTheoryLicenseCategories,
    resolveTheoryLicenseCategoryCodeFromSearchParams,
} from '../teoria/lib/license-categories';
import { getTheorySummary } from '../teoria/lib/theory-summary';
import { DrivingProgressCard } from './components/DrivingProgressCard';
import { QuickActions } from './components/QuickActions';
import { TheoryProgressCard } from './components/TheoryProgressCard';
import { WelcomeHeader } from './components/WelcomeHeader';
import { buildHomeDashboardData } from './lib/dashboard';

const getWelcomeName = (
    user: Awaited<ReturnType<typeof getCurrentUser>>,
): string => {
    if (!user) return 'Kursancie';

    const firstName = user.firstName.trim();
    if (firstName) return firstName;

    return user.email.split('@')[0] || 'Kursancie';
};

export default async function DashboardPage() {
    const [currentUser, courses, licenseCategories] = await Promise.all([
        getCurrentUser(),
        getMyCourses(),
        getTheoryLicenseCategories(),
    ]);
    const licenseCategoryCode = resolveTheoryLicenseCategoryCodeFromSearchParams(
        {},
        licenseCategories,
    );
    const theorySummary = await getTheorySummary(licenseCategoryCode);
    const dashboard = buildHomeDashboardData({ courses, theorySummary });

    return (
        <div className="space-y-6">
            <WelcomeHeader
                userName={getWelcomeName(currentUser)}
                progressSummary={dashboard.progressSummary}
            />

            <div className="space-y-4">
                <TheoryProgressCard {...dashboard.theory} />
                <DrivingProgressCard {...dashboard.driving} />
            </div>

            <QuickActions actions={dashboard.quickActions} />
        </div>
    );
}
