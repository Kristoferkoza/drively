import { privatePageMetadata } from '@/lib/seo/metadata';
import { getCurrentUser } from '@/server';

import { getMyCourses } from '../moje-kursy/lib/api';
import {
    getTheoryLicenseCategories,
    resolveTheoryLicenseCategoryCode,
} from '../teoria/lib/license-categories';
import { getTheorySummary } from '../teoria/lib/theory-summary';
import { DrivingProgressCard } from './components/DrivingProgressCard';
import { QuickActions } from './components/QuickActions';
import { TheoryProgressCard } from './components/TheoryProgressCard';
import { WelcomeHeader } from './components/WelcomeHeader';
import { buildHomeDashboardData } from './lib/dashboard';

export const metadata = privatePageMetadata(
    'Strona główna',
    'Szybko sprawdź najważniejsze zadania, postępy i skróty do nauki oraz kursów.',
);
const getWelcomeName = (
    user: Awaited<ReturnType<typeof getCurrentUser>>,
): string => {
    if (!user) return 'Kursancie';

    const firstName = user.firstName.trim();
    if (firstName) return firstName;

    return user.email.split('@')[0] || 'Kursancie';
};

const DashboardPage = async () => {
    const [currentUser, courses, licenseCategories] = await Promise.all([
        getCurrentUser(),
        getMyCourses(),
        getTheoryLicenseCategories(),
    ]);
    // The theory widget should track the category the student is actually
    // learning, so it follows the active course (falling back to any course,
    // then the resolver's own default) instead of always showing category B.
    const courseCategoryCode =
        courses.find((course) => course.status === 'ACTIVE')?.category ??
        courses[0]?.category;
    const licenseCategoryCode = resolveTheoryLicenseCategoryCode(
        courseCategoryCode,
        licenseCategories,
    );
    const theorySummary = await getTheorySummary(licenseCategoryCode);
    const dashboard = buildHomeDashboardData({ courses, theorySummary });

    return (
        <div className="space-y-8">
            <WelcomeHeader
                userName={getWelcomeName(currentUser)}
                progressSummary={dashboard.progressSummary}
            />

            {/* Lane marking - the road motif threading through the dashboard */}
            <div
                className="border-t-2 border-dashed border-blue-600/15"
                aria-hidden="true"
            />

            <div className="grid grid-cols-1 gap-4 lg:grid-cols-2">
                <TheoryProgressCard {...dashboard.theory} />
                <DrivingProgressCard {...dashboard.driving} />
            </div>

            <QuickActions actions={dashboard.quickActions} />
        </div>
    );
};

export default DashboardPage;
